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

import { TestDatabases } from '@backstage/backend-test-utils';
import { SearchDocumentCounts } from '../rules/documentSelectivity';
import { applyDocumentFilterToQuery } from './documents';

const databases = TestDatabases.create({ ids: ['POSTGRES_18'] });

describe('applyDocumentFilterToQuery', () => {
  it.each(databases.eachSupportedId())(
    'keeps nonmatches for a negated long $in when a matching search row has a null entity ID, %p',
    async databaseId => {
      const knex = await databases.init(databaseId);
      const counts = new SearchDocumentCounts();
      const tags = Array.from(
        { length: counts.thresholds.longList + 1 },
        (_, i) => `tag${i}`,
      );
      const query = knex
        .with(
          'search',
          ['entity_id', 'key', 'value'],
          knex.raw(
            `values ('a', 'metadata.tags', 'tag0'), (null, 'metadata.tags', 'tag1')`,
          ),
        )
        .with('entities', ['entity_id'], knex.raw(`values ('a'), ('b')`))
        .from('entities');

      applyDocumentFilterToQuery({
        filter: { $not: { 'metadata.tags': { $in: tags } } },
        targetQuery: query,
        onEntityIdField: 'entities.entity_id',
        knex,
        counts,
      });

      await expect(query.pluck('entity_id')).resolves.toEqual(['b']);
    },
  );
});
