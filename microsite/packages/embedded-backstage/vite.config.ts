import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const HELMET_STUB = '\0embedded-helmet-stub';

/**
 * Backstage components write to the page around the app: the catalog keeps its filters in
 * the URL with `window.history`, and `react-helmet` sets `document.title`. An embedded app
 * must leave both alone, and several apps can share a page. The catalog keeps its filters in
 * its own state instead, and the title is not set.
 */
function isolateFromPage(): Plugin {
  return {
    name: 'embedded-isolate-from-page',
    enforce: 'pre',
    resolveId(source) {
      return source === 'react-helmet' ? HELMET_STUB : undefined;
    },
    load(id) {
      return id === HELMET_STUB
        ? 'export const Helmet = () => null; export default Helmet;'
        : undefined;
    },
    transform(code, id) {
      if (!id.includes('plugin-catalog-react/dist/hooks/useEntityListProvider')) {
        return undefined;
      }
      const call = 'window.history?.replaceState(null, document.title, newUrl);';
      if (!code.includes(call)) {
        throw new Error(
          'The catalog no longer updates the URL like this, update isolateFromPage()',
        );
      }
      return code.replace(call, '');
    },
  };
}

// The bundle is loaded by the microsite at runtime, from `static/embedded-backstage`. It
// contains its own copy of React 18, which Backstage requires, so that it is independent of
// the React version of the microsite.
export default defineConfig({
  plugins: [isolateFromPage(), react()],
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
