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

import { runOutput } from '@backstage/cli-common';
import { findUnprivilegedUser } from './unprivilegedUser';

jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  runOutput: jest.fn(),
}));

function mockUsers(users: Record<string, { uid: string; gid: string }>) {
  jest.mocked(runOutput).mockImplementation(async ([, flag, name]) => {
    const user = users[name];
    if (!user) {
      throw new Error(`id: '${name}': no such user`);
    }
    return flag === '-u' ? user.uid : user.gid;
  });
}

describe('findUnprivilegedUser', () => {
  it('prefers postgres, falls back to nobody, and never returns root', async () => {
    mockUsers({
      postgres: { uid: '999', gid: '998' },
      nobody: { uid: '65534', gid: '65534' },
    });
    await expect(findUnprivilegedUser()).resolves.toEqual({
      name: 'postgres',
      uid: 999,
      gid: 998,
    });
    expect(runOutput).toHaveBeenCalledWith(['id', '-u', 'postgres']);

    mockUsers({ nobody: { uid: '65534', gid: '65534' } });
    await expect(findUnprivilegedUser()).resolves.toEqual({
      name: 'nobody',
      uid: 65534,
      gid: 65534,
    });

    mockUsers({ postgres: { uid: '0', gid: '0' } });
    await expect(findUnprivilegedUser()).resolves.toBeUndefined();

    mockUsers({ nobody: { uid: 'garbage', gid: '' } });
    await expect(findUnprivilegedUser()).resolves.toBeUndefined();

    mockUsers({});
    await expect(findUnprivilegedUser()).resolves.toBeUndefined();
  });
});
