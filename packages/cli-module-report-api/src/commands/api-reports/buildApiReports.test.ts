/*
 * Copyright 2022 The Backstage Authors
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
import { normalize } from 'node:path';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';

import { categorizePackageDirs } from './categorizePackageDirs';

import { buildApiReports } from './buildApiReports';
import { PackageGraph } from '@backstage/cli-node';
import { runSqlExtraction } from '../../lib/sql-reports';
import { runCliExtraction } from '../../lib/cli-reports';
import { runApiExtraction } from '../../lib/api-reports';

// create mocks for the dependencies of the `buildApiReports` function
jest.mock('../../lib/api-reports', () => ({
  runApiExtraction: jest.fn(),
}));
jest.mock('../../lib/cli-reports', () => ({
  runCliExtraction: jest.fn(),
}));
jest.mock('../../lib/sql-reports', () => ({
  runSqlExtraction: jest.fn(),
}));
jest.mock('./categorizePackageDirs', () => ({
  categorizePackageDirs: jest.fn().mockImplementation(async (p: string[]) => {
    console.log('categorizePackageDirs', p);
    return {
      tsPackageDirs: p,
      cliPackageDirs: p,
      sqlPackageDirs: [],
    };
  }),
}));

const mockDir = createMockDirectory();
overrideTargetPaths(mockDir.path);

jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([
  {
    dir: normalize(mockDir.resolve('packages/package-a')),
    packageJson: { name: 'package-a', version: '0.0.0' },
  },
  {
    dir: normalize(mockDir.resolve('packages/package-b')),
    packageJson: { name: 'package-b', version: '0.0.0' },
  },
  {
    dir: normalize(mockDir.resolve('plugins/plugin-a')),
    packageJson: { name: 'plugin-a', version: '0.0.0' },
  },
  {
    dir: normalize(mockDir.resolve('plugins/plugin-b')),
    packageJson: { name: 'plugin-b', version: '0.0.0' },
  },
  {
    dir: normalize(mockDir.resolve('plugins/plugin-c')),
    packageJson: { name: 'plugin-c', version: '0.0.0' },
  },
]);

describe('buildApiReports', () => {
  beforeEach(() => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        workspaces: { packages: ['packages/*', 'plugins/*'] },
      }),
      packages: {
        'package-a': {
          'package.json': '{}',
        },
        'package-b': {
          'package.json': '{}',
        },
        'package-c': {},
        'README.md': 'Hello World',
      },
      plugins: {
        'plugin-a': {
          'package.json': '{}',
        },
        'plugin-b': {
          'package.json': '{}',
        },
        'plugin-c': {
          'package.json': '{}',
        },
      },
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  jest.spyOn(console, 'log').mockImplementation(() => {});

  it('starts all reports together and waits for cleanup even when a report fails', async () => {
    jest.mocked(categorizePackageDirs).mockResolvedValueOnce({
      tsPackageDirs: ['ts'],
      cliPackageDirs: ['cli'],
      sqlPackageDirs: ['sql'],
    });
    const steps: string[] = [];
    jest.mocked(runApiExtraction).mockImplementationOnce(async () => {
      steps.push('ts');
      await Promise.resolve();
      steps.push('failed');
      throw new Error('TypeScript failed');
    });
    jest.mocked(runCliExtraction).mockImplementationOnce(async () => {
      steps.push('cli');
    });
    jest.mocked(runSqlExtraction).mockImplementationOnce(async () => {
      steps.push('sql');
      await new Promise(resolve => setImmediate(resolve));
      steps.push('cleanup');
    });

    await expect(buildApiReports([], { sqlReports: true })).rejects.toThrow(
      'TypeScript failed',
    );
    expect(steps).toEqual(['ts', 'cli', 'sql', 'failed', 'cleanup']);
  });

  it('leaves CLI concurrency uncapped when no other reports run', async () => {
    jest.mocked(categorizePackageDirs).mockResolvedValueOnce({
      tsPackageDirs: [],
      cliPackageDirs: ['cli'],
      sqlPackageDirs: ['sql'],
    });
    await buildApiReports([], {});
    expect(runCliExtraction).toHaveBeenCalledWith({
      packageDirs: ['cli'],
      isLocalBuild: true,
      maxConcurrency: undefined,
    });
    expect(runSqlExtraction).not.toHaveBeenCalled();
  });

  it('should run without any options', async () => {
    const opts = {};
    const paths: string[] = [];

    await buildApiReports(paths, opts);

    expect(categorizePackageDirs).toHaveBeenCalledWith([
      normalize('packages/package-a'),
      normalize('packages/package-b'),
      normalize('plugins/plugin-a'),
      normalize('plugins/plugin-b'),
      normalize('plugins/plugin-c'),
    ]);

    expect(runApiExtraction).toHaveBeenCalledWith({
      packageDirs: [
        normalize('packages/package-a'),
        normalize('packages/package-b'),
        normalize('plugins/plugin-a'),
        normalize('plugins/plugin-b'),
        normalize('plugins/plugin-c'),
      ],
      allowWarnings: [],
      isLocalBuild: true,
    });
    expect(runCliExtraction).toHaveBeenCalledWith({
      maxConcurrency: 4,
      packageDirs: [
        normalize('packages/package-a'),
        normalize('packages/package-b'),
        normalize('plugins/plugin-a'),
        normalize('plugins/plugin-b'),
        normalize('plugins/plugin-c'),
      ],
      isLocalBuild: true,
    });
  });

  describe('paths', () => {
    it('should generate API reports for one specific package', async () => {
      const paths = ['packages/package-a'];
      const opts = {};

      await buildApiReports(paths, opts);

      expect(categorizePackageDirs).toHaveBeenCalledWith([
        normalize('packages/package-a'),
      ]);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [normalize('packages/package-a')],
        allowWarnings: [],
        isLocalBuild: true,
      });
      expect(runCliExtraction).toHaveBeenCalledWith({
        maxConcurrency: 4,
        packageDirs: [normalize('packages/package-a')],
        isLocalBuild: true,
      });
    });
    it('should generate API reports for multiple specific packages', async () => {
      const paths = ['packages/package-a', 'packages/package-b'];
      const opts = {};

      await buildApiReports(paths, opts);

      expect(categorizePackageDirs).toHaveBeenCalledWith([
        normalize('packages/package-a'),
        normalize('packages/package-b'),
      ]);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        allowWarnings: [],
        isLocalBuild: true,
      });
      expect(runCliExtraction).toHaveBeenCalledWith({
        maxConcurrency: 4,
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        isLocalBuild: true,
      });
    });
    it('should generate API reports for all packages matching the glob pattern', async () => {
      const paths = ['packages/*'];
      const opts = {};

      await buildApiReports(paths, opts);

      expect(categorizePackageDirs).toHaveBeenCalledWith([
        normalize('packages/package-a'),
        normalize('packages/package-b'),
      ]);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        allowWarnings: [],
        isLocalBuild: true,
      });
      expect(runCliExtraction).toHaveBeenCalledWith({
        maxConcurrency: 4,
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        isLocalBuild: true,
      });
    });

    it('should generate API reports for all packages matching multiple glob patterns', async () => {
      const paths = ['packages/*', 'plugins/*a'];
      const opts = {};

      await buildApiReports(paths, opts);

      expect(categorizePackageDirs).toHaveBeenCalledWith([
        normalize('packages/package-a'),
        normalize('packages/package-b'),
        normalize('plugins/plugin-a'),
      ]);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
          normalize('plugins/plugin-a'),
        ],
        allowWarnings: [],
        isLocalBuild: true,
      });
      expect(runCliExtraction).toHaveBeenCalledWith({
        maxConcurrency: 4,
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
          normalize('plugins/plugin-a'),
        ],
        isLocalBuild: true,
      });
    });

    it('should generate API reports for specific packages and glob pattern', async () => {
      const opts = {};
      const paths = ['packages/package-a', 'plugins/*'];

      await buildApiReports(paths, opts);

      expect(categorizePackageDirs).toHaveBeenCalledWith([
        normalize('packages/package-a'),
        normalize('plugins/plugin-a'),
        normalize('plugins/plugin-b'),
        normalize('plugins/plugin-c'),
      ]);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('plugins/plugin-a'),
          normalize('plugins/plugin-b'),
          normalize('plugins/plugin-c'),
        ],
        allowWarnings: [],
        isLocalBuild: true,
      });
      expect(runCliExtraction).toHaveBeenCalledWith({
        maxConcurrency: 4,
        packageDirs: [
          normalize('packages/package-a'),
          normalize('plugins/plugin-a'),
          normalize('plugins/plugin-b'),
          normalize('plugins/plugin-c'),
        ],
        isLocalBuild: true,
      });
    });
    it('should throw an error if a path does not exist', async () => {
      const paths = ['packages/package-a', 'packages/package-c'];
      const opts = {};

      await expect(buildApiReports(paths, opts)).rejects.toThrow(
        'Invalid paths provided: packages/package-c',
      );
    });
  });
  describe('allowWarnings', () => {
    it('should accept single path value', async () => {
      const opts = {
        allowWarnings: 'packages/package-a',
      };
      const paths = ['packages/*'];

      await buildApiReports(paths, opts);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        allowWarnings: ['packages/package-a'],
        isLocalBuild: true,
      });
    });

    it('should accept multiple path values as comma separated string', async () => {
      const opts = {
        allowWarnings: 'packages/package-a,packages/package-b',
      };
      const paths = ['packages/*'];

      await buildApiReports(paths, opts);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        allowWarnings: ['packages/package-a', 'packages/package-b'],
        isLocalBuild: true,
      });
    });

    it('should accept multiple path values as comma separated string with spaces', async () => {
      const opts = {
        allowWarnings: 'packages/package-a, packages/package-b',
      };
      const paths = ['packages/*'];

      await buildApiReports(paths, opts);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        allowWarnings: ['packages/package-a', 'packages/package-b'],
        isLocalBuild: true,
      });
    });
  });
  describe('allowAllWarnings', () => {
    it('should accept boolean values', async () => {
      const opts = {
        allowAllWarnings: true,
      };
      const paths = ['packages/*'];

      await buildApiReports(paths, opts);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        allowWarnings: true,
        isLocalBuild: true,
      });
    });
  });
  describe('isCI', () => {
    it('should set localBuild to false if CI option is passed', async () => {
      const opts = {
        ci: true,
      };
      const paths = ['packages/*'];

      await buildApiReports(paths, opts);

      expect(runApiExtraction).toHaveBeenCalledWith({
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        allowWarnings: [],
        isLocalBuild: false,
      });
      expect(runCliExtraction).toHaveBeenCalledWith({
        maxConcurrency: 4,
        packageDirs: [
          normalize('packages/package-a'),
          normalize('packages/package-b'),
        ],
        isLocalBuild: false,
      });
    });
  });
});
