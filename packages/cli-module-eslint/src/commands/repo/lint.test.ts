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

import { cli } from 'cleye';
import {
  PackageGraph,
  SuccessCache,
  runWorkerQueueThreads,
} from '@backstage/cli-node';
import { detectPackageManager } from '@backstage/cli-node/alpha';
import lint from './lint';

jest.mock('cleye', () => ({ cli: jest.fn() }));
jest.mock('@backstage/cli-common', () => ({
  targetPaths: {
    workspaceRootDir: '/workspace',
    installationRootDir: '/workspace/apps/backstage',
  },
}));
jest.mock('@backstage/cli-node', () => ({
  ...jest.requireActual('@backstage/cli-node'),
  PackageGraph: { listTargetPackages: jest.fn() },
  SuccessCache: { create: jest.fn().mockReturnValue({}) },
  runWorkerQueueThreads: jest.fn(),
}));
jest.mock('@backstage/cli-node/alpha', () => ({
  ...jest.requireActual('@backstage/cli-node/alpha'),
  detectPackageManager: jest.fn(),
}));

describe('repo lint formatter resolution', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (PackageGraph.listTargetPackages as jest.Mock).mockResolvedValue([]);
    (runWorkerQueueThreads as jest.Mock).mockResolvedValue({ results: [] });
  });

  const friendly = require.resolve('eslint-formatter-friendly');

  it.each([
    // The formatter prints paths relative to the installation
    ['eslint-formatter-friendly', friendly, [['/workspace/apps/backstage']]],
    ['friendly', friendly, []],
    ['json', 'json', []],
    ['./custom-formatter.js', './custom-formatter.js', []],
  ])(
    'passes the %s formatter to the worker',
    async (format, expectedFormat, expectedChdirCalls) => {
      (cli as jest.Mock).mockReturnValue({ flags: { format } });
      const chdir = jest.spyOn(process, 'chdir').mockImplementation(() => {});
      const forceColor = process.env.FORCE_COLOR;
      try {
        await lint({ args: [], info: { usage: 'repo lint' } } as any);
        expect(runWorkerQueueThreads).toHaveBeenCalledWith(
          expect.objectContaining({
            context: expect.objectContaining({ format: expectedFormat }),
          }),
        );
        expect(chdir.mock.calls).toEqual(expectedChdirCalls);
      } finally {
        chdir.mockRestore();
        if (forceColor === undefined) {
          delete process.env.FORCE_COLOR;
        } else {
          process.env.FORCE_COLOR = forceColor;
        }
      }
    },
  );
});

describe('repo lint success cache', () => {
  const cache = { read: jest.fn(), write: jest.fn() };
  const loadLockfile = jest.fn();
  const forceColor = process.env.FORCE_COLOR;

  beforeEach(() => {
    jest.clearAllMocks();
    (cli as jest.Mock).mockReturnValue({
      flags: { format: 'json', successCache: true },
    });
    (SuccessCache.create as jest.Mock).mockReturnValue(cache);
    cache.read.mockResolvedValue(new Set(['cached-sha']));
    cache.write.mockResolvedValue(undefined);
    (detectPackageManager as jest.Mock).mockResolvedValue({
      loadLockfile,
      lockfileName: () => 'yarn.lock',
    });
    (PackageGraph.listTargetPackages as jest.Mock).mockResolvedValue([
      {
        dir: '/workspace/packages/a',
        packageJson: {
          name: 'a',
          scripts: { lint: 'backstage-cli package lint' },
        },
      },
    ]);
    (runWorkerQueueThreads as jest.Mock).mockResolvedValue({
      results: [{ relativeDir: 'packages/a', failed: false, sha: 'new-sha' }],
    });
  });

  afterEach(() => {
    if (forceColor === undefined) {
      delete process.env.FORCE_COLOR;
    } else {
      process.env.FORCE_COLOR = forceColor;
    }
  });

  it('runs without the cache when the lockfile cannot be read', async () => {
    loadLockfile.mockRejectedValue(new Error('no lockfile'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await lint({ args: [], info: { usage: 'repo lint' } } as any);

      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(
          'Failed to read yarn.lock, linting without the success cache',
        ),
      );
    } finally {
      warn.mockRestore();
    }
    expect(cache.read).not.toHaveBeenCalled();
    expect(cache.write).not.toHaveBeenCalled();
    expect(runWorkerQueueThreads).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [expect.objectContaining({ parentHash: undefined })],
        context: expect.objectContaining({
          shouldCache: false,
          successCache: undefined,
        }),
      }),
    );
  });

  it('uses the cache when the lockfile can be read', async () => {
    loadLockfile.mockResolvedValue({
      getDependencyTreeHash: jest.fn().mockReturnValue('tree-hash'),
    });

    await lint({ args: [], info: { usage: 'repo lint' } } as any);

    expect(cache.read).toHaveBeenCalledTimes(1);
    expect(runWorkerQueueThreads).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [expect.objectContaining({ parentHash: expect.any(String) })],
        context: expect.objectContaining({
          shouldCache: true,
          successCache: new Set(['cached-sha']),
        }),
      }),
    );
    expect(cache.write).toHaveBeenCalledWith(['new-sha']);
  });

  it('fails when the cache cannot be read, rather than warning about the lockfile', async () => {
    loadLockfile.mockResolvedValue({
      getDependencyTreeHash: jest.fn().mockReturnValue('tree-hash'),
    });
    cache.read.mockRejectedValue(new Error('cache read failed'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await expect(
        lint({ args: [], info: { usage: 'repo lint' } } as any),
      ).rejects.toThrow('cache read failed');

      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
    expect(runWorkerQueueThreads).not.toHaveBeenCalled();
    expect(cache.write).not.toHaveBeenCalled();
  });
});
