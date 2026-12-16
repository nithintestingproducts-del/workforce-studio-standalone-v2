import { defineConfig } from 'vite';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { scopePrototypeCss } from './src/prototype/scopeCss';

export default defineConfig(({ mode }) => ({
  // `--mode deploy`: relative asset paths, so dist/ runs from any folder or host.
  base: mode === 'deploy' ? './' : '/',
  define: mode === 'deploy' ? { 'import.meta.env.VITE_HASH_ROUTER': 'true' } : {},
  plugins: [react(), tailwindcss()],
  build: {
    sourcemap: mode !== 'deploy',
    rollupOptions: {
      output: {
        // `three` (plus the SVGLoader addon) gets its own named, cacheable chunk
        // so the 3D line-up loads lazily and does not bloat the main bundle.
        manualChunks: { three: ['three'] },
      },
    },
    // Raised from 500 to 650 kB only because of the `three` chunk (~607 kB raw, see manualChunks above). The existing index chunk is larger and still warns.
    chunkSizeWarningLimit: 650,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // CSS from the designer's prototype (src/prototype) applies only inside `.proto`, so it never touches this app's own pages.
  css: { postcss: { plugins: [scopePrototypeCss()] } },
  assetsInclude: ['**/*.svg'],
}));
