/*
 * Copyright 2020 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  NormalizedOutputOptions,
  OutputAsset,
  OutputChunk,
  PluginContext,
} from 'rollup';

import { cssEntryPoints } from './plugins';
import { createMockDirectory } from '@backstage/backend-test-utils';

// Helper to call generateBundle hook which can be a function or ObjectHook
async function callGenerateBundle(
  plugin: ReturnType<typeof cssEntryPoints>,
  ctx: PluginContext,
  options: NormalizedOutputOptions,
  bundle: Record<string, OutputChunk | OutputAsset>,
  isWrite: boolean,
) {
  const hook = plugin.generateBundle;
  if (typeof hook === 'function') {
    await hook.call(ctx, options, bundle, isWrite);
  } else if (hook && typeof hook === 'object' && 'handler' in hook) {
    await hook.handler.call(ctx, options, bundle, isWrite);
  }
}

const context = {
  meta: {
    rollupVersion: '0.0.0',
    watchMode: false,
  },
} as PluginContext;

describe('cssEntryPoints', () => {
  it('should be created with correct name', () => {
    const plugin = cssEntryPoints({
      entryPoints: [],
      targetDir: '/dev',
    });
    expect(plugin.name).toBe('backstage-css-entry-points');
  });

  describe('with createMockDirectory', () => {
    const mockDir = createMockDirectory();

    const emittedFiles: Array<{ fileName: string; source: string }> = [];
    const emitContext = {
      ...context,
      emitFile: (file: { fileName: string; source: string }) => {
        emittedFiles.push(file);
        return 'asset-id';
      },
    } as unknown as PluginContext;

    beforeEach(() => {
      emittedFiles.length = 0;
      mockDir.setContent({
        dev: {
          src: {
            css: {
              'styles.css': '@import "./base.css";\n.root { color: red; }',
              'base.css': '.base { margin: 0; }',
            },
          },
        },
      });
    });

    it('should not emit when isWrite is false', async () => {
      const plugin = cssEntryPoints({
        entryPoints: [
          {
            mount: './css/styles.css',
            path: './src/css/styles.css',
            name: 'css/styles.css',
            ext: '.css',
          },
        ],
        targetDir: mockDir.resolve('dev'),
      });

      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist') } as NormalizedOutputOptions,
        {},
        false,
      );

      expect(emittedFiles).toHaveLength(0);
    });

    it('should emit only CSS entry points with resolved imports', async () => {
      const plugin = cssEntryPoints({
        entryPoints: [
          // Non-CSS entry should be ignored
          { mount: '.', path: './src/index.ts', name: 'index', ext: '.ts' },
          {
            mount: './css/styles.css',
            path: './src/css/styles.css',
            name: 'css/styles.css',
            ext: '.css',
          },
        ],
        targetDir: mockDir.resolve('dev'),
      });

      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist') } as NormalizedOutputOptions,
        {},
        true,
      );

      // Only CSS file should be emitted, not the .ts entry
      expect(emittedFiles).toHaveLength(1);
      expect(emittedFiles[0].fileName).toBe('css/styles.css');
      expect(emittedFiles[0].source).toContain('.base { margin: 0; }');
      expect(emittedFiles[0].source).toContain('.root { color: red; }');
      expect(emittedFiles[0].source).not.toContain('@import');
    });

    it('should only emit once per output directory', async () => {
      const plugin = cssEntryPoints({
        entryPoints: [
          {
            mount: './css/styles.css',
            path: './src/css/styles.css',
            name: 'css/styles.css',
            ext: '.css',
          },
        ],
        targetDir: mockDir.resolve('dev'),
      });

      // First call should emit
      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist') } as NormalizedOutputOptions,
        {},
        true,
      );
      expect(emittedFiles).toHaveLength(1);

      // Second call to same dir should not emit again
      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist') } as NormalizedOutputOptions,
        {},
        true,
      );
      expect(emittedFiles).toHaveLength(1);

      // Call to different dir should emit
      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist2') } as NormalizedOutputOptions,
        {},
        true,
      );
      expect(emittedFiles).toHaveLength(2);
    });
  });
});
