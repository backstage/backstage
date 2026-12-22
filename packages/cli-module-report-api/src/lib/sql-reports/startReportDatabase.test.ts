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
import { getPortPromise } from 'portfinder';
import { startReportDatabase } from './startReportDatabase';

jest.mock('@internal/embedded-postgres', () => ({
  findUnprivilegedUser: jest.fn(),
  startEmbeddedPostgres: jest.fn(),
}));
jest.mock('portfinder', () => ({ getPortPromise: jest.fn() }));

afterEach(() => {
  jest.restoreAllMocks();
  jest.resetAllMocks();
});

it('drops root privileges and retries a port collision once', async () => {
  jest.replaceProperty(globalThis, 'process', { ...process, getuid: () => 0 });
  const start = jest.mocked(startEmbeddedPostgres);
  await expect(startReportDatabase('pg')).rejects.toThrow('cannot run as root');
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
  await expect(startReportDatabase('pg')).rejects.toThrow('port in use');
  expect(start).toHaveBeenCalledTimes(2);
  expect(start).toHaveBeenLastCalledWith(
    expect.objectContaining({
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
  await expect(startReportDatabase('pg')).rejects.toThrow('initdb failed');
  expect(startEmbeddedPostgres).toHaveBeenCalledTimes(1);
  expect(findUnprivilegedUser).not.toHaveBeenCalled();
});
