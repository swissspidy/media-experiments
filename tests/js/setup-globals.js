/**
 * External dependencies
 */
import { Blob as BlobPolyfill, File as FilePolyfill } from 'node:buffer';
import { vi } from 'vitest';

globalThis.Blob = BlobPolyfill;
globalThis.File = FilePolyfill;

globalThis.SCRIPT_DEBUG = true;
globalThis.FFMPEG_CDN_URL = 'https://example.com';
globalThis.MEDIAPIPE_CDN_URL = 'https://example.com';
globalThis.PDFJS_CDN_URL = 'https://example.com';

// See https://github.com/jsdom/jsdom/issues/1721
if ( typeof window.URL.createObjectURL === 'undefined' ) {
	Object.defineProperty( window.URL, 'createObjectURL', {
		value: vi.fn().mockImplementation( () => {
			return 'blob:foobar';
		} ),
	} );
}
