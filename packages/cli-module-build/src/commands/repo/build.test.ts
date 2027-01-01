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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { PackageGraph } from '@backstage/cli-node';
import fs from 'fs-extra';
import { productionPack } from '../../lib/packager/productionPack';
import build from './build';

describe('repo build', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    {
      backstage: { role: 'node-library' as const },
      buildScript: 'backstage-cli package build --role cli',
    },
    { backstage: undefined, buildScript: 'backstage-cli package build' },
  ])(
    'builds and packs a CLI with "$buildScript"',
    async ({ backstage, buildScript }) => {
      const dir = createMockDirectory();
      const packageJson = {
        name: 'test-library',
        version: '1.0.0',
        backstage,
        scripts: { build: buildScript },
        main: 'bin/test-cli',
        files: ['dist'],
      };
      dir.setContent({
        'package.json': JSON.stringify(packageJson),
        'src/index.ts': 'export const value = 42;',
      });
      jest
        .spyOn(PackageGraph, 'listTargetPackages')
        .mockResolvedValue([{ dir: dir.path, packageJson }]);
      await build({
        args: [],
        info: { name: 'repo build', usage: 'backstage-cli repo build' },
      });
      expect(
        await fs.readFile(dir.resolve('dist/index.cjs.js'), 'utf8'),
      ).toContain('42');
      expect(await fs.pathExists(dir.resolve('dist/index.d.ts'))).toBe(false);
      const target = createMockDirectory();
      await productionPack({ packageDir: dir.path, targetDir: target.path });
      expect(await fs.readJson(target.resolve('package.json'))).toMatchObject({
        main: './dist/index.cjs.js',
      });
    },
  );
});
