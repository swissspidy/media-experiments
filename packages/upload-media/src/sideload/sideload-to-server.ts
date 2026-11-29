/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';
import { transformAttachment } from '@wordpress/media-utils';

/**
 * Internal dependencies
 */
import type { Attachment, CreateSideloadFile, RestAttachment } from '../types';
import { flattenFormData } from './flatten-form-data';

/**
 * Uploads a file to the server without creating an attachment.
 *
 * @param file           Media File to Save.
 * @param attachmentId   Parent attachment ID.
 * @param additionalData Additional data to include in the request.
 * @param signal         Abort signal.
 *
 * @return The saved attachment.
 */
export async function sideloadToServer(
	file: File,
	attachmentId: RestAttachment[ 'id' ],
	additionalData: CreateSideloadFile = {},
	signal?: AbortSignal
) {
	// Create upload payload.
	const data = new FormData();
	data.append( 'file', file, file.name || file.type.replace( '/', '.' ) );
	// Tells the server that this sideload is not part of core's
	// client-side media pipeline, which uses the same endpoint
	// but finalizes sub-sizes separately.
	data.append( 'mexp_sideload', 'true' );
	for ( const [ key, value ] of Object.entries( additionalData ) ) {
		flattenFormData(
			data,
			key,
			value as string | Record< string, string > | undefined
		);
	}

	return transformAttachment(
		await apiFetch< RestAttachment >( {
			path: `/wp/v2/media/${ attachmentId }/sideload`,
			body: data,
			method: 'POST',
			signal,
		} )
	) as Attachment;
}
