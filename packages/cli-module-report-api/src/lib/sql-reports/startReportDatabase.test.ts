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

import {
  findUnprivilegedUser,
  startEmbeddedPostgres,
} from '@internal/embedded-postgres';
import { realpathSync } from 'node:fs';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { getPortPromise } from 'portfinder';
import { startReportDatabase } from './startReportDatabase';

jest.mock('@internal/embedded-postgres', () => ({
  findUnprivilegedUser: jest.fn(),
  startEmbeddedPostgres: jest.fn(),
}));
jest.mock('portfinder', () => ({ getPortPromise: jest.fn() }));

const project = createMockDirectory();
const aliasOnly = createMockDirectory();

beforeEach(() => {
  overrideTargetPaths(project.path);
  project.setContent({
    'package.json': '{}',
    'node_modules/embedded-postgres/package.json': JSON.stringify({
      name: 'embedded-postgres',
      main: 'index.js',
    }),
    'node_modules/embedded-postgres/index.js': '',
    'node_modules/embedded-postgres-19/index.js': '',
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.resetAllMocks();
});

it('does not substitute a versioned alias when embedded-postgres is missing', async () => {
  overrideTargetPaths(aliasOnly.path);
  aliasOnly.setContent({
    'package.json': JSON.stringify({
      devDependencies: { 'embedded-postgres-19': 'npm:embedded-postgres@19' },
    }),
    'node_modules/embedded-postgres-19/index.js': '',
  });
  await expect(startReportDatabase()).rejects.toThrow(
    'SQL reports require embedded-postgres',
  );
  expect(startEmbeddedPostgres).not.toHaveBeenCalled();
});

it('drops root privileges and retries a port collision once', async () => {
  jest.replaceProperty(globalThis, 'process', { ...process, getuid: () => 0 });
  const start = jest.mocked(startEmbeddedPostgres);
  await expect(startReportDatabase()).rejects.toThrow('cannot run as root');
  expect(start).not.toHaveBeenCalled();

  jest
    .mocked(findUnprivilegedUser)
    .mockResolvedValue({ name: 'postgres', uid: 999, gid: 998 });
  jest
    .mocked(getPortPromise)
    .mockResolvedValueOnce(8000)
    .mockResolvedValueOnce(8001);
  start.mockRejectedValue(
    Object.assign(new Error('port in use'), { collision: true }),
  );
  await expect(startReportDatabase()).rejects.toThrow('port in use');
  expect(start).toHaveBeenCalledTimes(2);
  expect(start).toHaveBeenLastCalledWith(
    expect.objectContaining({
      modulePath: realpathSync(
        project.resolve('node_modules/embedded-postgres/index.js'),
      ),
      uid: 999,
      gid: 998,
      connection: expect.objectContaining({ port: 8001 }),
    }),
  );
});

it('propagates other startup errors without retrying', async () => {
  jest.replaceProperty(globalThis, 'process', {
    ...process,
    getuid: () => 1000,
  });
  jest
    .mocked(startEmbeddedPostgres)
    .mockRejectedValue(new Error('initdb failed'));
  await expect(startReportDatabase()).rejects.toThrow('initdb failed');
  expect(startEmbeddedPostgres).toHaveBeenCalledTimes(1);
  expect(findUnprivilegedUser).not.toHaveBeenCalled();
});
