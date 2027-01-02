/*
 * Copyright 2021 The Backstage Authors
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

import { mockServices, TestDatabases } from '@backstage/backend-test-utils';
import { NotFoundError } from '@backstage/errors';
import { DefaultCatalogDatabase } from './DefaultCatalogDatabase';
import { applyDatabaseMigrations } from './migrations';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'DefaultCatalogDatabase, %p',
  databaseId => {
    it('propagates a missing entity error through the transaction', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      const db = new DefaultCatalogDatabase({
        database: knex,
        logger: mockServices.logger.mock(),
      });

      await expect(
        db.transaction(tx =>
          db.refresh(tx, { entityRef: 'component:default/missing' }),
        ),
      ).rejects.toThrow(NotFoundError);
    });
  },
);
