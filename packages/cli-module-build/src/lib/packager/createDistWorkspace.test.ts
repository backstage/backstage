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
import fs from 'fs-extra';
import * as tar from 'tar';
import { run, targetPaths } from '@backstage/cli-common';
import { PackageGraph } from '@backstage/cli-node';
import { createDistWorkspace } from './createDistWorkspace';
import { createTarArchive } from './createTarArchive';
import { compilePackageConfigSchemas, productionPack } from './productionPack';

jest.mock('tar', () => ({
  extract: jest.fn(),
}));

jest.mock('./createTarArchive', () => ({
  createTarArchive: jest.fn(),
}));

jest.mock('./productionPack', () => ({
  compilePackageConfigSchemas: jest.fn(async () => new Map()),
  productionPack: jest.fn(),
}));

jest.mock('@backstage/cli-common', () => ({
  run: jest.fn(),
  targetPaths: {
    rootDir: '/mock-root',
    resolveRoot: jest.fn((...parts: string[]) =>
      ['/mock-root', ...parts].join('/'),
    ),
  },
}));

jest.mock('@backstage/cli-node', () => ({
  PackageRoles: {
    detectRoleFromPackage: jest.fn(() => 'backend-plugin'),
  },
  PackageGraph: {
    listTargetPackages: jest.fn(),
    fromPackages: jest.fn(),
  },
  runConcurrentTasks: jest.fn(async (tasks: Array<() => Promise<void>>) => {
    for (const task of tasks) {
      await task();
    }
  }),
}));

describe('createDistWorkspace', () => {
  const mockDir = createMockDirectory();

  beforeEach(async () => {
    jest.clearAllMocks();
    await fs.outputFile(mockDir.resolve('yarn.lock'), '');
    await fs.outputFile(mockDir.resolve('package.json'), '{}');
    await fs.outputFile(
      mockDir.resolve('packages/app/package.json'),
      JSON.stringify({ name: 'app' }),
    );

    (targetPaths as { rootDir: string }).rootDir = mockDir.path;
    (targetPaths.resolveRoot as jest.Mock).mockImplementation(
      (...parts: string[]) => mockDir.resolve(...parts),
    );

    const pkgNode = {
      name: 'app',
      dir: mockDir.resolve('packages/app'),
      packageJson: { name: 'app', version: '1.0.0' },
    };

    (PackageGraph.listTargetPackages as jest.Mock).mockResolvedValue([pkgNode]);
    (PackageGraph.fromPackages as jest.Mock).mockReturnValue({
      collectPackageNames: jest.fn(() => new Set(['app'])),
      get: jest.fn(() => pkgNode),
    });
    (compilePackageConfigSchemas as jest.Mock).mockResolvedValue(new Map());
    (productionPack as jest.Mock).mockResolvedValue(undefined);
  });

  it('creates a dist workspace with skeleton archive', async () => {
    const targetDir = mockDir.resolve('dist-workspace');
    const logger = { log: jest.fn(), warn: jest.fn() };

    const result = await createDistWorkspace(['app'], {
      targetDir,
      skeleton: 'skeleton.tar.gz',
      logger,
    });

    expect(result.targetDir).toBe(targetDir);
    expect(result.targets).toHaveLength(1);
    expect(
      await fs.pathExists(mockDir.resolve('dist-workspace/yarn.lock')),
    ).toBe(true);
    expect(
      await fs.pathExists(mockDir.resolve('dist-workspace/package.json')),
    ).toBe(true);
    expect(createTarArchive).toHaveBeenCalledWith(
      {
        file: mockDir.resolve('dist-workspace/skeleton.tar.gz'),
        cwd: targetDir,
        gzip: true,
        portable: true,
      },
      ['packages/app/package.json'],
    );
  });

  it('uses yarn pack and tar.extract when alwaysPack is true', async () => {
    const targetDir = mockDir.resolve('dist-workspace');
    const logger = { log: jest.fn(), warn: jest.fn() };

    await createDistWorkspace(['app'], {
      targetDir,
      alwaysPack: true,
      logger,
    });

    expect(run).toHaveBeenCalledWith(
      'yarn',
      [
        'pack',
        '--filename',
        mockDir.resolve('dist-workspace/packages/app/temp-archive.tgz'),
      ],
      expect.objectContaining({
        cwd: mockDir.resolve('packages/app'),
      }),
    );
    expect(tar.extract).toHaveBeenCalledWith({
      file: mockDir.resolve('dist-workspace/packages/app/temp-archive.tgz'),
      cwd: mockDir.resolve('dist-workspace/packages/app'),
      strip: 1,
    });
  });
});
