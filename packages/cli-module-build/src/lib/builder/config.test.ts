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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { BackstagePackageJson } from '@backstage/cli-node';
import { ExternalOption, OutputOptions, rollup } from 'rollup';
import { makeRollupConfigs } from './config';
import { Output } from './types';

describe('makeRollupConfigs', () => {
  const mockDir = createMockDirectory();

  it('should mark external modules correctly', async () => {
    const importerPath = '/some/path.ts'; // when specified we don't care about the path

    const [config] = await makeRollupConfigs({
      outputs: new Set([Output.cjs]),
      packageJson: {
        name: 'test',
        version: '0.0.0',
        main: './src/index.ts',
      },
      workspacePackages: [],
    });
    const external = config.external as Exclude<
      ExternalOption,
      string | RegExp | (string | RegExp)[]
    >;

    expect(external('foo', importerPath, false)).toBe(true);
    expect(external('./foo', importerPath, false)).toBe(false);
    expect(external('/foo', importerPath, false)).toBe(false);
    expect(external('.\\foo', importerPath, false)).toBe(false);
    expect(external('c:\\foo', importerPath, false)).toBe(false);
    expect(external('@foo/bar', importerPath, false)).toBe(true);
    expect(external('../foo', importerPath, false)).toBe(false);

    // Modules without an importer are entry points, i.e. not external
    expect(external('foo', undefined, false)).toBe(false);
    expect(external('./foo', undefined, false)).toBe(false);
    expect(external('/foo', undefined, false)).toBe(false);
    expect(external('.\\foo', undefined, false)).toBe(false);
    expect(external('c:\\foo', undefined, false)).toBe(false);
    expect(external('@foo/bar', undefined, false)).toBe(false);
    expect(external('../foo', undefined, false)).toBe(false);

    // After modules have been resolved they're never marked as external
    expect(external('foo', importerPath, true)).toBe(false);
    expect(external('./foo', importerPath, true)).toBe(false);
    expect(external('/foo', importerPath, true)).toBe(false);
    expect(external('.\\foo', importerPath, true)).toBe(false);
    expect(external('c:\\foo', importerPath, true)).toBe(false);
    expect(external('@foo/bar', importerPath, true)).toBe(false);
    expect(external('../foo', importerPath, true)).toBe(false);

    // Node.js built-ins remain external after resolution
    expect(external('node:stream', importerPath, true)).toBe(true);
  });

  it.each([
    { name: '.ts files', index: 'export const a = 1;', needed: false },
    {
      name: 'an .mts file',
      index: `export * from './module.mts';`,
      needed: true,
    },
    {
      name: 'a package of type module',
      index: 'export const a = 1;',
      type: 'module' as const,
      needed: true,
    },
  ])('knows if ES module output is needed for $name', async t => {
    mockDir.setContent({
      'src/index.ts': t.index,
      'src/module.mts': 'export const b = 1;',
    });
    const [{ isOutputNeeded, ...config }] = await makeRollupConfigs({
      targetDir: mockDir.path,
      outputs: new Set([Output.cjs]),
      packageJson: {
        name: 'test',
        version: '0.0.0',
        type: t.type,
        main: './src/index.ts',
      } as BackstagePackageJson,
      workspacePackages: [],
    });
    const [commonJs, esModule] = config.output as OutputOptions[];

    const bundle = await rollup(config);
    expect(isOutputNeeded!(commonJs)).toBe(true);
    await bundle.generate(commonJs);
    expect(isOutputNeeded!(esModule)).toBe(t.needed);

    const { output } = await bundle.generate(esModule);
    expect(output.length > 0).toBe(t.needed);
    await bundle.close();
  });
});
