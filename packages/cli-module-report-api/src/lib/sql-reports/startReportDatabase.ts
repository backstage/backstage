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
import { randomUUID } from 'node:crypto';
import { getPortPromise } from 'portfinder';

export async function startReportDatabase(modulePath: string) {
  const isRoot = process.getuid?.() === 0;
  const runAs = isRoot ? await findUnprivilegedUser() : undefined;
  if (isRoot && !runAs) {
    throw new Error(
      "Postgres cannot run as root. Run SQL reports as a non-root user or provide a 'postgres' or 'nobody' system user.",
    );
  }
  const host = '127.0.0.1';
  for (let attempt = 0; ; attempt++) {
    const connection = {
      host,
      user: 'postgres',
      password: randomUUID(),
      port: await getPortPromise({ host }),
    };
    try {
      const server = await startEmbeddedPostgres({
        modulePath,
        uid: runAs?.uid,
        gid: runAs?.gid,
        connection: {
          ...connection,
          flags: {
            initdb: ['--no-sync'],
            postgres: [
              '-F',
              '-h',
              host,
              '-c',
              'jit=off',
              '-c',
              'synchronous_commit=off',
            ],
          },
        },
      });
      return { server, connection };
    } catch (error) {
      // Another process may have bound our port while initdb was running.
      if (attempt || !error.collision) throw error;
    }
  }
}
