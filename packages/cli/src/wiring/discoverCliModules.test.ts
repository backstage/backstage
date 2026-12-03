/*
 * Copyright 2026 The Backstage Authors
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

import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { targetPaths } from '@backstage/cli-common';
import { discoverCliModules, isTypeScriptModule } from './discoverCliModules';

describe('isTypeScriptModule', () => {
  it('detects TypeScript file URLs and paths', () => {
    expect(isTypeScriptModule('file:///repo/packages/mod/src/index.ts')).toBe(
      true,
    );
    expect(isTypeScriptModule('file:///repo/packages/mod/src/index.mts')).toBe(
      true,
    );
    expect(isTypeScriptModule('file:///repo/packages/mod/src/index.cts')).toBe(
      true,
    );
    expect(isTypeScriptModule('/repo/packages/mod/src/index.TS')).toBe(true);

    expect(
      isTypeScriptModule('file:///repo/node_modules/mod/dist/index.cjs.js'),
    ).toBe(false);
    expect(isTypeScriptModule('file:///repo/mod/dist/index.mjs')).toBe(false);
    expect(isTypeScriptModule('/repo/mod/dist/index.cjs')).toBe(false);
  });
});

describe('discoverCliModules', () => {
  const mockDir = createMockDirectory();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('discovers cli-module packages and ignores others', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'root',
        dependencies: {
          'dep-cli-module': '*',
          'not-a-cli-module': '*',
        },
        devDependencies: {
          'dev-cli-module': '*',
          'missing-pkg': '*',
        },
      }),
      node_modules: {
        'dep-cli-module': {
          'package.json': JSON.stringify({
            name: 'dep-cli-module',
            main: 'dist/index.cjs.js',
            backstage: { role: 'cli-module' },
          }),
          dist: {
            'index.cjs.js': 'module.exports = {};',
          },
        },
        'dev-cli-module': {
          'package.json': JSON.stringify({
            name: 'dev-cli-module',
            main: 'src/index.ts',
            backstage: { role: 'cli-module' },
          }),
          src: {
            'index.ts': 'export default {};',
          },
        },
        'not-a-cli-module': {
          'package.json': JSON.stringify({
            name: 'not-a-cli-module',
            main: 'index.js',
            backstage: { role: 'node-library' },
          }),
          'index.js': 'module.exports = {};',
        },
      },
    });

    jest.spyOn(targetPaths, 'rootDir', 'get').mockReturnValue(mockDir.path);

    const modules = discoverCliModules();
    expect(modules).toEqual([
      pathToFileURL(
        realpathSync(
          mockDir.resolve('node_modules/dep-cli-module/dist/index.cjs.js'),
        ),
      ).href,
      pathToFileURL(
        realpathSync(
          mockDir.resolve('node_modules/dev-cli-module/src/index.ts'),
        ),
      ).href,
    ]);
    expect(modules.some(isTypeScriptModule)).toBe(true);
  });

  it('returns an empty array when root package.json cannot be read', () => {
    mockDir.setContent({});
    jest.spyOn(targetPaths, 'rootDir', 'get').mockReturnValue(mockDir.path);

    expect(discoverCliModules()).toEqual([]);
  });

  it('loads a TypeScript CLI module with JSON and extensionless imports once nodeTransform is registered', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: '@internal/cli-module-example',
        version: '0.1.0',
        main: 'src/index.ts',
        backstage: { role: 'cli-module' },
      }),
      src: {
        'index.ts': [
          "import packageJson from '../package.json';",
          'export default {',
          '  name: packageJson.name,',
          "  loadCommand: () => import('./commands/example'),",
          '};',
        ].join('\n'),
        commands: {
          'example.ts': [
            'export default function example(arg: string) {',
            '  return `Hello, ${arg}!`;',
            '}',
          ].join('\n'),
        },
      },
    });

    const nodeTransformPath = require.resolve(
      '@backstage/cli-node/config/nodeTransform.cjs',
    );
    const entryUrl = pathToFileURL(mockDir.resolve('src/index.ts')).href;

    const output = execFileSync(
      'node',
      [
        '-e',
        [
          `const [, transformPath, entryUrl] = process.argv;`,
          `require(transformPath);`,
          `(async () => {`,
          `  const mod = await import(entryUrl);`,
          `  const exported = mod.default?.default ?? mod.default;`,
          `  const cmdMod = await exported.loadCommand();`,
          `  const cmdFn = cmdMod.default?.default ?? cmdMod.default;`,
          `  process.stdout.write(JSON.stringify({ name: exported.name, result: cmdFn('World') }));`,
          `})();`,
        ].join('\n'),
        nodeTransformPath,
        entryUrl,
      ],
      { encoding: 'utf8' },
    );

    expect(JSON.parse(output)).toEqual({
      name: '@internal/cli-module-example',
      result: 'Hello, World!',
    });
  });
});
