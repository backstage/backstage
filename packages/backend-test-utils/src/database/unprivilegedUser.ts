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

import { readFileSync } from 'node:fs';

/** An existing system user that embedded Postgres can run as. */
export type UnprivilegedUser = {
  name: string;
  uid: number;
  gid: number;
};

const candidateNames = ['postgres', 'nobody'];

/**
 * Finds an existing unprivileged system user to run embedded Postgres as when
 * the tests run as root. Postgres refuses to run as root, and initdb also
 * requires the user to have an entry in the passwd database, so an arbitrary
 * uid can't be used.
 */
export function findUnprivilegedUser(
  passwdPath = '/etc/passwd',
): UnprivilegedUser | undefined {
  let passwd: string;
  try {
    passwd = readFileSync(passwdPath, 'utf8');
  } catch {
    return undefined;
  }

  const users = new Map<string, UnprivilegedUser>();
  for (const line of passwd.split('\n')) {
    const [name, , uid, gid] = line.split(':');
    const user = { name, uid: Number(uid), gid: Number(gid) };
    if (
      candidateNames.includes(name) &&
      Number.isInteger(user.uid) &&
      Number.isInteger(user.gid) &&
      user.uid !== 0
    ) {
      users.set(name, user);
    }
  }
  return candidateNames.map(name => users.get(name)).find(Boolean);
}
