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

import { realpathSync } from 'node:fs';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { PackageGraph } from '@backstage/cli-node';
import { resolveEmbeddedPostgres } from './resolveEmbeddedPostgres';

const project = createMockDirectory();
overrideTargetPaths(project.path);

function postgres(version: string) {
  return {
    'package.json': JSON.stringify({
      name: 'embedded-postgres',
      version,
      main: 'index.js',
    }),
    'index.js': '',
  };
}

afterEach(() => jest.restoreAllMocks());

it('selects by installed version across workspaces, including prereleases and aliases', async () => {
  project.setContent({
    'package.json': JSON.stringify({
      devDependencies: { 'embedded-postgres': '*' },
    }),
    'node_modules/embedded-postgres': postgres('18.3.0-beta.9'),
    'packages/backend/package.json': '{}',
    'packages/backend/node_modules/pg-latest': postgres('18.3.0-beta.10'),
    'packages/backend/node_modules/embedded-postgres-16': postgres('16.0.0'),
  });
  jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([
    {
      dir: project.resolve('packages/backend'),
      packageJson: {
        name: 'backend',
        version: '1.0.0',
        devDependencies: {
          'pg-latest': 'npm:embedded-postgres@*',
          'embedded-postgres-16': 'npm:embedded-postgres@16',
        },
      },
    },
  ]);
  await expect(resolveEmbeddedPostgres()).resolves.toEqual({
    version: '18.3.0-beta.10',
    modulePath: realpathSync(
      project.resolve('packages/backend/node_modules/pg-latest/index.js'),
    ),
  });
});

it('supports an alias alone and explains how to fix a missing installation', async () => {
  jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([]);
  project.setContent({
    'package.json': JSON.stringify({
      optionalDependencies: {
        'embedded-postgres-17': 'npm:embedded-postgres@17',
      },
    }),
  });
  await expect(resolveEmbeddedPostgres()).rejects.toThrow(
    'SQL reports require embedded-postgres',
  );
  project.addContent({
    'node_modules/embedded-postgres-17': postgres('17.0.0'),
  });
  await expect(resolveEmbeddedPostgres()).resolves.toMatchObject({
    version: '17.0.0',
  });
});
