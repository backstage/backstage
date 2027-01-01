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

/** An existing system user that embedded Postgres can run as. */
export type UnprivilegedUser = {
  name: string;
  uid: number;
  gid: number;
};

const candidateNames = ['postgres', 'nobody'];

async function lookupId(
  flag: '-u' | '-g',
  name: string,
): Promise<number | undefined> {
  try {
    const output = await runOutput(['id', flag, name]);
    const id = Number(output);
    return output && Number.isInteger(id) ? id : undefined;
  } catch {
    // The user doesn't exist, or the id command isn't available
    return undefined;
  }
}

/**
 * Finds an existing unprivileged system user to run embedded Postgres as when
 * the caller runs as root. Postgres refuses to run as root, and initdb also
 * requires the user to be known to the system, so an arbitrary uid can't be
 * used. The lookup goes through the id command rather than reading
 * /etc/passwd, so that users from other sources such as LDAP are found too,
 * the same way that initdb itself looks them up.
 */
export async function findUnprivilegedUser(): Promise<
  UnprivilegedUser | undefined
> {
  for (const name of candidateNames) {
    const uid = await lookupId('-u', name);
    const gid = await lookupId('-g', name);
    if (uid !== undefined && gid !== undefined && uid !== 0) {
      return { name, uid, gid };
    }
  }
  return undefined;
}
