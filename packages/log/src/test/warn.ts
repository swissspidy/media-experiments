/**
 * External dependencies
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Internal dependencies
 */
import { warn } from '..';
import { logged } from '../utils';

const consoleSpy = vi.spyOn( console, 'warn' ).mockImplementation( () => {} );

describe( 'warn', () => {
	const initialScriptDebug = SCRIPT_DEBUG;

	beforeEach( () => {
		consoleSpy.mockClear();
	} );

	afterEach( () => {
		SCRIPT_DEBUG = initialScriptDebug;
		logged.clear();
		consoleSpy.mockClear();
	} );

	it( 'logs to console.warn when SCRIPT_DEBUG is set to `true`', () => {
		SCRIPT_DEBUG = true;
		warn( 'warning' );

		expect( console.warn ).toHaveBeenLastCalledWith( 'warning' );
	} );

	it( 'does not log to console.warn if SCRIPT_DEBUG not set to `true`', () => {
		SCRIPT_DEBUG = false;
		warn( 'warning' );

		expect( console.warn ).not.toHaveBeenCalled();
	} );

	it( 'should show a message once', () => {
		SCRIPT_DEBUG = true;
		warn( 'warning' );
		warn( 'warning' );

		expect( console.warn ).toHaveBeenCalledTimes( 1 );
	} );
} );
