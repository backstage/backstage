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

import { execFileSync } from 'node:child_process';

/** An existing system user that embedded Postgres can run as. */
export type UnprivilegedUser = {
  name: string;
  uid: number;
  gid: number;
};

const candidateNames = ['postgres', 'nobody'];

function lookupId(flag: '-u' | '-g', name: string): number | undefined {
  try {
    const output = execFileSync('id', [flag, name], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const id = Number(output);
    return output && Number.isInteger(id) ? id : undefined;
  } catch {
    // The user doesn't exist, or the id command isn't available
    return undefined;
  }
}

/**
 * Finds an existing unprivileged system user to run embedded Postgres as when
 * the tests run as root. Postgres refuses to run as root, and initdb also
 * requires the user to be known to the system, so an arbitrary uid can't be
 * used. The lookup goes through the id command rather than reading
 * /etc/passwd, so that users from other sources such as LDAP are found too,
 * the same way that initdb itself looks them up.
 */
export function findUnprivilegedUser(): UnprivilegedUser | undefined {
  for (const name of candidateNames) {
    const uid = lookupId('-u', name);
    const gid = lookupId('-g', name);
    if (uid !== undefined && gid !== undefined && uid !== 0) {
      return { name, uid, gid };
    }
  }
  return undefined;
}
