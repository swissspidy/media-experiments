/**
 * External dependencies
 */
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig( {
	resolve: {
		alias: [
			{
				find: /^.+\.wasm$/,
				replacement: fileURLToPath(
					new URL( './tests/js/wasm-stub.js', import.meta.url )
				),
			},
		],
	},
	test: {
		environment: 'jsdom',
		include: [
			'packages/*/src/**/test/*.[jt]s?(x)',
			'packages/*/src/**/?(*.)test.[jt]s?(x)',
		],
		exclude: [ '**/node_modules/**', '**/dist/**', '**/dist-types/**' ],
		setupFiles: [ './tests/js/setup-globals.js' ],
		coverage: {
			provider: 'v8',
			reporter: [ 'lcov' ],
			reportsDirectory: './artifacts/logs',
			include: [ 'packages/*/src/**' ],
			exclude: [ '**/test/**', '**/@types/**' ],
		},
	},
} );
