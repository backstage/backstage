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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { startEmbeddedDb } from './startEmbeddedDb';

describe('embedded PostgreSQL configuration', () => {
  const dir = createMockDirectory();

  it('rejects invalid options and external connection settings only for the embedded client', async () => {
    const options = { configPaths: [dir.resolve('config.yaml')] };
    for (const [connection, key] of [
      [{ port: 70000 }, 'port'],
      [{ flags: { postgres: 'invalid' } }, 'flags.postgres'],
      [{ connectionString: 'postgres://external/db' }, 'connectionString'],
      [{ type: 'azure' }, 'type'],
    ] as const) {
      dir.setContent({
        'config.yaml': JSON.stringify({
          backend: { database: { client: 'embedded-postgres', connection } },
        }),
      });
      await expect(startEmbeddedDb(options)).rejects.toThrow(
        `Invalid backend.database.connection for embedded PostgreSQL: ${key}`,
      );
    }

    dir.setContent({
      'config.yaml': JSON.stringify({
        backend: { database: { client: 'pg', connection: { type: 'azure' } } },
      }),
    });
    await expect(startEmbeddedDb(options)).resolves.toEqual({
      immediateInterrupt: false,
      embeddedDb: undefined,
    });
  });
});
