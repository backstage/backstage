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

import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const bin = resolve(__dirname, '../bin/backstage-cli-module-plugin-analyzer');

it('checks the eager default export of each frontend feature', async () => {
  const root = await mkdtemp(join(tmpdir(), 'backstage-feature-size-'));
  try {
    const plugin = join(root, 'packages/plugin');
    const backend = join(root, 'packages/backend');
    await mkdir(plugin, { recursive: true });
    await mkdir(backend);
    await writeFile(
      join(root, 'package.json'),
      JSON.stringify({
        name: 'test-repo',
        private: true,
        workspaces: ['packages/*'],
      }),
    );
    await writeFile(join(root, 'yarn.lock'), '');
    await writeFile(join(root, 'tsconfig.json'), '{}');
    await writeFile(
      join(plugin, 'package.json'),
      JSON.stringify({
        name: 'test-plugin',
        backstage: { role: 'frontend-plugin' },
        exports: { '.': './index.ts', './alpha': './alpha.ts' },
      }),
    );
    await writeFile(
      join(backend, 'package.json'),
      JSON.stringify({
        name: 'test-backend',
        backstage: { role: 'backend-plugin' },
      }),
    );
    await writeFile(join(plugin, 'index.ts'), 'export const unused = 1;');
    const source = `
      import react from 'react';
      export default {
        $$type: '@backstage/FrontendPlugin' as const,
        react,
        load: () => import('./missing-lazy-target'),
      };
    `;
    const entry = join(plugin, 'alpha.ts');
    await writeFile(entry, source);
    const { stdout } = await run(bin, ['repo', 'analyze-eager-size'], {
      cwd: root,
    });
    expect(stdout).toMatch(/^test-plugin\/alpha: (\d+) B gzip/m);
    expect(stdout).not.toContain('test-backend');
    const budget = stdout.match(/(\d+) B gzip/)![1];

    await writeFile(
      entry,
      `${source}export const unrelated = '${'xyz'.repeat(5000)}';`,
    );
    await expect(
      run(bin, ['repo', 'analyze-eager-size', '--check', budget], {
        cwd: root,
      }),
    ).resolves.toMatchObject({ stdout });

    const moduleDir = join(root, 'packages/module');
    await mkdir(moduleDir);
    await writeFile(
      join(moduleDir, 'package.json'),
      JSON.stringify({
        name: '@test/module',
        backstage: { role: 'frontend-plugin-module' },
        main: 'index.ts',
      }),
    );
    await writeFile(
      join(moduleDir, 'index.ts'),
      "export default { $$type: '@backstage/FrontendModule' as const };",
    );
    const check = [
      'repo',
      'analyze-eager-size',
      '--check',
      '0k',
      '--override',
      `test-plugin=${budget}`,
    ];
    await expect(run(bin, check, { cwd: root })).rejects.toMatchObject({
      stdout: expect.stringMatching(/@test\/module: .*exceeds 0 B budget/),
    });
    await expect(
      run(bin, [...check, '--override', '@test/module=50K'], { cwd: root }),
    ).resolves.toMatchObject({
      stdout: expect.stringContaining('test-plugin/alpha'),
    });

    // Zod and MUI must resolve and contribute bytes, even though React is shared.
    for (const name of ['zod', '@mui/material/styles']) {
      const dir = join(plugin, 'node_modules', name);
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'package.json'), JSON.stringify({ name }));
      await writeFile(
        join(dir, 'index.js'),
        `export default "retained ${name}";`,
      );
    }
    await writeFile(
      join(plugin, 'helper.ts'),
      "import zod from 'zod'; export function helper() { return zod.toUpperCase(); }",
    );
    await writeFile(
      entry,
      `${source.replace(
        'react,',
        'react, zod, styles, helper,',
      )}import {helper} from './helper'; import zod from 'zod'; import styles from '@mui/material/styles';`,
    );
    await expect(
      run(bin, ['repo', 'analyze-eager-size', '--check', budget], {
        cwd: root,
      }),
    ).rejects.toMatchObject({
      code: 1,
      stdout: expect.stringMatching(
        /^ +[\d.]+ (?:kB|B) {2}packages\/plugin\/alpha\.ts → zod \(2 importers\)$/m,
      ),
    });

    const jsonCheck = await run(
      bin,
      [
        'repo',
        'analyze-eager-size',
        '--check',
        '0',
        '--override',
        '@test/module=50k',
        '--output',
        'json',
      ],
      { cwd: root },
    ).catch(error => error);
    expect(jsonCheck.code).toBe(1);
    const { entries } = JSON.parse(jsonCheck.stdout);
    const feature = entries.find(
      (item: { name: string }) => item.name === 'test-plugin/alpha',
    );
    const { featureBytes, dependencies, unattributedBytes } = feature.breakdown;
    expect(dependencies).toContainEqual(
      expect.objectContaining({
        name: 'zod',
        importPath: [
          'packages/plugin/alpha.ts',
          'packages/plugin/node_modules/zod/index.js',
        ],
        importerCount: 2,
      }),
    );
    expect(featureBytes).toBeGreaterThan(0);
    expect(
      dependencies.map((dep: { name: string }) => dep.name).sort(),
    ).toEqual(['@mui/material/styles', 'zod']);
    expect(
      featureBytes +
        unattributedBytes +
        dependencies.reduce(
          (sum: number, dep: { rawBytes: number }) => sum + dep.rawBytes,
          0,
        ),
    ).toBe(feature.rawBytes);
    expect(
      entries.find((item: { name: string }) => item.name === '@test/module'),
    ).not.toHaveProperty('breakdown');

    await rm(join(plugin, 'node_modules'), { recursive: true });
    const missingDependencies = run(bin, ['repo', 'analyze-eager-size'], {
      cwd: root,
    });
    for (const name of ['zod', '@mui/material/styles']) {
      await expect(missingDependencies).rejects.toMatchObject({
        code: 1,
        stderr: expect.stringContaining(`Can't resolve '${name}'`),
      });
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 60_000);
