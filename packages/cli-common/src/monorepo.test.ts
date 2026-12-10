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

import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assertMonorepoDetected } from './monorepo';

const yarnRepo = {
  tool: { type: 'yarn' },
  rootDir: '/repo',
  rootPackage: { packageJson: { name: 'root', workspaces: ['packages/*'] } },
  packages: [
    { packageJson: { name: 'example' }, dir: '/repo/packages/example' },
  ],
};

const undetectedRepo = {
  tool: { type: 'root' },
  rootDir: '/repo',
  rootPackage: { packageJson: { name: 'root', workspaces: ['packages/*'] } },
  packages: [{ packageJson: { name: 'root' }, dir: '/repo' }],
};

const singlePackageRepo = {
  tool: { type: 'root' },
  rootDir: '/repo',
  rootPackage: { packageJson: { name: 'root' } },
  packages: [{ packageJson: { name: 'root' }, dir: '/repo' }],
};

describe('assertMonorepoDetected', () => {
  it('returns the repository unchanged for a detected tool', () => {
    expect(assertMonorepoDetected(yarnRepo)).toBe(yarnRepo);
  });

  it('throws a clear error when workspaces are declared without a lockfile', () => {
    expect(() => assertMonorepoDetected(undetectedRepo)).toThrow(
      /no lockfile next to it/,
    );
  });

  it('calls the callback instead of throwing when given one', () => {
    const messages: string[] = [];
    const repo = assertMonorepoDetected(undetectedRepo, message =>
      messages.push(message),
    );
    expect(repo).toBe(undetectedRepo);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/no lockfile next to it/);
  });

  it('does not throw for a single package without workspaces', () => {
    expect(assertMonorepoDetected(singlePackageRepo)).toBe(singlePackageRepo);
  });

  it('throws when the fallback returns a package nested in an undetected workspace', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cli-common-test-'));
    try {
      await fs.mkdir(path.join(dir, 'packages', 'backend'), {
        recursive: true,
      });
      await fs.writeFile(
        path.join(dir, 'package.json'),
        JSON.stringify({ name: 'root', workspaces: ['packages/*'] }),
      );
      await fs.writeFile(
        path.join(dir, 'packages', 'backend', 'package.json'),
        JSON.stringify({ name: 'backend' }),
      );
      const nestedFallbackRepo = {
        tool: { type: 'root' },
        rootDir: path.join(dir, 'packages', 'backend'),
        rootPackage: { packageJson: { name: 'backend' } },
        packages: [
          {
            packageJson: { name: 'backend' },
            dir: path.join(dir, 'packages', 'backend'),
          },
        ],
      };
      expect(() => assertMonorepoDetected(nestedFallbackRepo)).toThrow(
        new RegExp(
          `package.json with "workspaces" in ${dir.replace(/\//g, '\\/')}`,
        ),
      );
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});
