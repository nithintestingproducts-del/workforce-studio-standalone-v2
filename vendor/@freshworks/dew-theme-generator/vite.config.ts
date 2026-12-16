/// <reference types='vitest' />
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import * as path from 'path';
import viteCompression from 'vite-plugin-compression2';
import { analyzer } from 'vite-bundle-analyzer';

export default defineConfig(() => ({
	root: __dirname,
	cacheDir: '../../node_modules/.vite/packages/dew-theme-generator',
	plugins: [
		dts({
			entryRoot: 'src',
			tsconfigPath: path.join(__dirname, 'tsconfig.lib.json'),
			insertTypesEntry: true,
			copyDtsFiles: false,
			compilerOptions: {
				sourceMap: false,
				declarationMap: false,
			},
		}),
		viteCompression({ algorithm: 'brotliCompress' }),
		analyzer({
			openAnalyzer: true,
			enabled: process.env.ANALYZE === 'true',
		}),
	],
	// Configuration for building your library.
	// See: https://vitejs.dev/guide/build.html#library-mode
	build: {
		outDir: './dist',
		emptyOutDir: true,
		reportCompressedSize: true,
		sourcemap: false,
		commonjsOptions: {
			transformMixedEsModules: true,
		},
		lib: {
			// Could also be a dictionary or array of multiple entry points.
			entry: ['src/index.ts'],
			name: 'TailwindPaletteGenerator', // UMD case : window.TailwindPaletteGenerator
			fileName: 'index',
			formats: ['es' as const, 'umd' as const],
		},
		rollupOptions: {
			// External packages that should not be bundled into your library.
			external: [],
		},
	},
	test: {
		watch: false,
		globals: true,
		environment: 'node',
		include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
		reporters: ['default'],
		coverage: {
			reportsDirectory: './test-output/vitest/coverage',
			provider: 'v8' as const,
		},
	},
}));
