import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// The bundle is loaded by the microsite at runtime, from `static/embedded-backstage`. It
// contains its own copy of React 18, which Backstage requires, so that it is independent of
// the React version of the microsite.
export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    // The TechDocs plugin renders into its documentation with the `react-dom/client` of
    // React 18, or with the `react-dom` of React 17. The build of a Backstage app sets this.
    'process.env.HAS_REACT_DOM_CLIENT': 'true',
  },
  resolve: {
    alias: {
      // The catalog plugin exports entities as CSV with a library that is written for
      // Node.js and needs `Buffer` and `stream`. The library has a build for browsers.
      'csv-stringify/lib/sync': 'csv-stringify/lib/browser/sync.js',
    },
  },
  build: {
    outDir: resolve(__dirname, '../../static/embedded-backstage'),
    emptyOutDir: true,
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'embedded-backstage.js',
    },
    chunkSizeWarningLimit: 10000,
  },
});
