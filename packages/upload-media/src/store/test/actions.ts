/**
 * External dependencies
 */
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

/**
 * WordPress dependencies
 */
import { createRegistry } from '@wordpress/data';
import { store as preferencesStore } from '@wordpress/preferences';

/**
 * Internal dependencies
 */
import { store as uploadStore } from '..';
import { ItemStatus, OperationType, type QueueItem } from '../types';
import { vipsTerminateWorker } from '../utils/vips';

type WPDataRegistry = ReturnType< typeof createRegistry >;

vi.mock( '@wordpress/blob', () => ( {
	__esModule: true,
	createBlobURL: vi.fn( () => 'blob:foo' ),
	isBlobURL: vi.fn( ( str: string ) => str.startsWith( 'blob:' ) ),
	revokeBlobURL: vi.fn(),
} ) );

const { mockImageFromPdf } = vi.hoisted( () => ( {
	mockImageFromPdf: new File( [], 'example.jpg', {
		lastModified: 1234567891,
		type: 'image/jpeg',
	} ),
} ) );

vi.mock( '@mexp/pdf', () => ( {
	getImageFromPdf: vi.fn( () => mockImageFromPdf ),
} ) );

vi.mock( '../utils/vips', () => ( {
	vipsCancelOperations: vi.fn( () => true ),
	vipsTerminateWorker: vi.fn( () => undefined ),
} ) );

function createRegistryWithStores() {
	// Create a registry and register used stores.
	const registry = createRegistry();
	// @ts-ignore
	[ uploadStore, preferencesStore ].forEach( registry.register );
	return registry;
}

const jpegFile = new File( [], 'example.jpg', {
	lastModified: 1234567891,
	type: 'image/jpeg',
} );

const mp4File = new File( [], 'amazing-video.mp4', {
	lastModified: 1234567891,
	type: 'video/mp4',
} );

describe( 'actions', () => {
	let registry: WPDataRegistry;
	beforeEach( () => {
		registry = createRegistryWithStores();
		registry.dispatch( uploadStore ).pauseQueue();
	} );

	describe( 'addItem', () => {
		it( 'adds an item to the queue', () => {
			registry.dispatch( uploadStore ).addItem( {
				file: jpegFile,
			} );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				1
			);
			expect(
				registry.select( uploadStore ).getItems()[ 0 ]
			).toStrictEqual(
				expect.objectContaining( {
					id: expect.any( String ),
					file: jpegFile,
					sourceFile: jpegFile,
					status: ItemStatus.Processing,
					attachment: {
						url: expect.stringMatching( /^blob:/ ),
					},
				} )
			);
		} );
	} );

	describe( 'addItems', () => {
		it( 'adds multiple items to the queue', () => {
			registry.dispatch( uploadStore ).addItems( {
				files: [ jpegFile, mp4File ],
			} );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				2
			);
			expect(
				registry.select( uploadStore ).getItems()[ 0 ]
			).toStrictEqual(
				expect.objectContaining( {
					id: expect.any( String ),
					file: jpegFile,
					sourceFile: jpegFile,
					status: ItemStatus.Processing,
					attachment: {
						url: expect.stringMatching( /^blob:/ ),
					},
				} )
			);
			expect(
				registry.select( uploadStore ).getItems()[ 1 ]
			).toStrictEqual(
				expect.objectContaining( {
					id: expect.any( String ),
					file: mp4File,
					sourceFile: mp4File,
					status: ItemStatus.Processing,
					attachment: {
						url: expect.stringMatching( /^blob:/ ),
					},
				} )
			);
		} );
	} );

	describe( 'addItemFromUrl', () => {
		it( 'adds an item to the queue for downloading', async () => {
			await registry.dispatch( uploadStore ).addItemFromUrl( {
				url: 'https://example.com/example.jpg',
			} );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				1
			);
			expect( registry.select( uploadStore ).getItems()[ 0 ] ).toEqual(
				expect.objectContaining( {
					id: expect.any( String ),
					sourceUrl: 'https://example.com/example.jpg',
					file: expect.any( File ),
					sourceFile: expect.any( File ),
					status: ItemStatus.Processing,
					attachment: {
						url: undefined,
					},
					operations: [
						[
							OperationType.FetchRemoteFile,
							{
								url: 'https://example.com/example.jpg',
								fileName: 'example.jpg',
							},
						],
						OperationType.Prepare,
					],
				} )
			);
		} );
	} );

	describe( 'muteExistingVideo', () => {
		it( 'adds an item to the queue for downloading', async () => {
			await registry.dispatch( uploadStore ).muteExistingVideo( {
				id: 1234,
				url: 'https://example.com/awesome-video.mp4',
			} );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				1
			);

			const item: QueueItem = registry
				.select( uploadStore )
				.getItems()[ 0 ];

			expect( item ).toStrictEqual(
				expect.objectContaining( {
					id: expect.any( String ),
					sourceUrl: 'https://example.com/awesome-video.mp4',
					file: expect.any( File ),
					sourceFile: expect.any( File ),
					sourceAttachmentId: 1234,
					status: ItemStatus.Processing,
					attachment: {
						url: 'https://example.com/awesome-video.mp4',
					},
					operations: [
						[
							OperationType.FetchRemoteFile,
							{
								fileName: 'awesome-video.mp4',
								newFileName: 'awesome-video-muted.mp4',
								url: 'https://example.com/awesome-video.mp4',
							},
						],
						OperationType.MuteVideo,
						OperationType.Upload,
					],
				} )
			);
		} );
	} );

	describe( 'optimizeExistingItem', () => {
		it( 'adds an item to the queue for downloading', async () => {
			await registry.dispatch( uploadStore ).optimizeExistingItem( {
				id: 1234,
				url: 'https://example.com/awesome-video.mp4',
			} );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				1
			);

			const item: QueueItem = registry
				.select( uploadStore )
				.getItems()[ 0 ];

			expect( item ).toEqual(
				expect.objectContaining( {
					abortController: expect.any( AbortController ),
					id: expect.any( String ),
					sourceUrl: 'https://example.com/awesome-video.mp4',
					file: expect.any( File ),
					sourceFile: expect.any( File ),
					sourceAttachmentId: 1234,
					status: ItemStatus.Processing,
					attachment: {
						url: 'https://example.com/awesome-video.mp4',
						poster: undefined,
					},
					operations: [
						[
							OperationType.FetchRemoteFile,
							{
								url: 'https://example.com/awesome-video.mp4',
								fileName: 'awesome-video.mp4',
								newFileName: 'awesome-video-optimized.mp4',
								posterUrl: undefined,
							},
						],
						[
							OperationType.Compress,
							{ requireApproval: undefined },
						],
						OperationType.GenerateMetadata,
						OperationType.Upload,
						OperationType.ThumbnailGeneration,
						OperationType.UploadPoster,
					],
				} )
			);
		} );
	} );

	describe( 'grantApproval', () => {
		it( 'should approve upload by attachment ID', async () => {
			registry.dispatch( uploadStore ).addItem( {
				file: jpegFile,
				sourceAttachmentId: 1234,
			} );

			registry.dispatch( uploadStore ).grantApproval( 1234 );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				1
			);
			expect(
				registry.select( uploadStore ).getItems()[ 0 ]
			).toStrictEqual(
				expect.objectContaining( {
					status: ItemStatus.Processing,
				} )
			);
		} );

		it( 'should do nothing for an invalid attachment ID', async () => {
			registry.dispatch( uploadStore ).addItem( {
				file: jpegFile,
				sourceAttachmentId: 1234,
			} );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				1
			);

			const item = registry.select( uploadStore ).getItems()[ 0 ];

			await registry.dispatch( uploadStore ).grantApproval( 5678 );

			expect( registry.select( uploadStore ).getItems()[ 0 ] ).toBe(
				item
			);
		} );
	} );

	describe( 'rejectApproval', () => {
		it( 'should cancel upload by attachment ID', async () => {
			const onError = vi.fn();
			registry.dispatch( uploadStore ).addItem( {
				file: jpegFile,
				sourceAttachmentId: 1234,
				onError,
			} );

			await registry.dispatch( uploadStore ).rejectApproval( 1234 );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				0
			);

			// Manual cancellation should not trigger the callback to avoid an unnecessary snackbar notice.
			expect( onError ).not.toHaveBeenCalled();
		} );

		it( 'should do nothing for an invalid attachment ID', async () => {
			registry.dispatch( uploadStore ).addItem( {
				file: jpegFile,
				sourceAttachmentId: 1234,
			} );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				1
			);

			const item = registry.select( uploadStore ).getItems()[ 0 ];

			await registry.dispatch( uploadStore ).rejectApproval( 5678 );

			expect( registry.select( uploadStore ).getItems()[ 0 ] ).toBe(
				item
			);
		} );
	} );

	describe( 'removeItem', () => {
		beforeEach( () => {
			( vipsTerminateWorker as Mock ).mockClear();
		} );

		it( 'terminates the vips worker once the queue is fully empty', async () => {
			registry.dispatch( uploadStore ).addItem( { file: jpegFile } );

			const [ item ] = registry.select( uploadStore ).getItems();

			await registry.dispatch( uploadStore ).removeItem( item.id );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				0
			);
			expect( vipsTerminateWorker ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'does not terminate the vips worker while other items remain queued', async () => {
			registry.dispatch( uploadStore ).addItem( { file: jpegFile } );
			registry.dispatch( uploadStore ).addItem( { file: mp4File } );

			const [ first ] = registry.select( uploadStore ).getItems();

			await registry.dispatch( uploadStore ).removeItem( first.id );

			expect( registry.select( uploadStore ).getItems() ).toHaveLength(
				1
			);
			expect( vipsTerminateWorker ).not.toHaveBeenCalled();
		} );
	} );
} );
