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

import { TestDatabases, mockServices } from '@backstage/backend-test-utils';
import { Entity } from '@backstage/catalog-model';
import { applyDatabaseMigrations } from '../../migrations';
import {
  DbFinalEntitiesRow,
  DbRefreshStateReferencesRow,
  DbRefreshStateRow,
  DbRelationsRow,
  DbSearchRow,
  DbStitchQueueRow,
} from '../../tables';
import { markForStitching } from './markForStitching';
import { performStitching } from './performStitching';
import { buildEntityDocument } from './buildEntityDocument';
import { writeSearchDocument } from './writeSearchDocument';
import { syncSearchRows } from './syncSearchRows';
import { getDeferredStitchableEntities } from './getDeferredStitchableEntities';

jest.mock('./syncSearchRows', () => {
  const actual = jest.requireActual('./syncSearchRows');
  return { ...actual, syncSearchRows: jest.fn(actual.syncSearchRows) };
});

const syncSearchRowsMock = syncSearchRows as jest.MockedFunction<
  typeof syncSearchRows
>;

jest.setTimeout(60_000);

const databases = TestDatabases.create();

it.each(databases.eachSupportedId())(
  'rejects an outer transaction before touching publication or queue state for %p',
  async databaseId => {
    const knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
    await markForStitching({ knex, entityRefs: ['k:ns/n'] });
    const claim = await getStitchClaim(knex, 'k:ns/n');
    const queueBefore = await knex('stitch_queue');
    await knex.transaction(async tx => {
      await expect(
        performStitching({
          knex: tx,
          logger: mockServices.logger.mock(),
          ...claim,
        }),
      ).rejects.toThrow('root database connection');
    });
    expect(await knex('stitch_queue')).toEqual(queueBefore);
    expect(await knex('final_entities')).toEqual([]);
    expect(
      String((await knex('catalog_generation_counter').first()).generation),
    ).toBe('0');
  },
);

it.each(databases.eachSupportedId())(
  'rejects an expired claim without disturbing its successor for %p',
  async databaseId => {
    const knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
    await knex<DbRefreshStateRow>('refresh_state').insert({
      entity_id: 'my-id',
      entity_ref: 'k:ns/n',
      unprocessed_entity: '{}',
      processed_entity: JSON.stringify({
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n', namespace: 'ns' },
      }),
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await markForStitching({ knex, entityRefs: ['k:ns/n'] });
    const logger = mockServices.logger.mock();
    await performStitching({
      knex,
      logger,
      ...(await getStitchClaim(knex, 'k:ns/n')),
    });
    const original = await knex('final_entities');
    const originalSearch = await knex('search');
    await knex('refresh_state').update({
      processed_entity: JSON.stringify({
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n', namespace: 'ns', description: 'Updated' },
      }),
    });
    await markForStitching({ knex, entityRefs: ['k:ns/n'] });
    const [expired] = await getDeferredStitchableEntities({
      knex,
      batchSize: 1,
      stitchTimeout: { seconds: 0 },
    });
    const [successor] = await getDeferredStitchableEntities({
      knex,
      batchSize: 1,
      stitchTimeout: { minutes: 1 },
    });
    const queued = await knex('stitch_queue');
    await expect(performStitching({ knex, logger, ...expired })).resolves.toBe(
      'abandoned',
    );
    await expect(knex('final_entities')).resolves.toEqual(original);
    await expect(knex('search')).resolves.toEqual(originalSearch);
    await expect(knex('stitch_queue')).resolves.toEqual(queued);
    expect(
      String((await knex('catalog_generation_counter').first()).generation),
    ).toBe('1');
    await expect(
      performStitching({ knex, logger, ...successor }),
    ).resolves.toBe('changed');
    expect(await knex('final_entities')).toHaveLength(1);
    expect(await knex('final_entities')).not.toEqual(original);
    expect(await knex('search')).not.toHaveLength(0);
    await expect(knex('stitch_queue')).resolves.toEqual([]);
  },
);

it.each(databases.eachSupportedId())(
  'sorts relations in code unit order for %p',
  async databaseId => {
    const knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
    const logger = mockServices.logger.mock();

    await knex<DbRefreshStateRow>('refresh_state').insert({
      entity_id: 'my-id',
      entity_ref: 'k:ns/n',
      unprocessed_entity: JSON.stringify({}),
      processed_entity: JSON.stringify({
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n', namespace: 'ns' },
      }),
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    const relation = (type: string, target: string): DbRelationsRow => ({
      originating_entity_id: 'my-id',
      source_entity_ref: 'k:ns/n',
      type,
      target_entity_ref: target,
    });
    await knex<DbRelationsRow>('relations').insert([
      relation('b', 'k:ns/x'),
      relation('a', 'k:ns/ab'),
      relation('Z', 'k:ns/x'),
      relation('a', 'k:ns/a-c'),
      relation('a', 'k:ns/a_b'),
    ]);
    await markForStitching({ knex, entityRefs: ['k:ns/n'] });

    await performStitching({
      knex,
      logger,
      ...(await getStitchClaim(knex, 'k:ns/n')),
    });

    const [row] = await knex<DbFinalEntitiesRow>('final_entities');
    expect(JSON.parse(row.final_entity!).relations).toEqual([
      { type: 'Z', targetRef: 'k:ns/x' },
      { type: 'a', targetRef: 'k:ns/a-c' },
      { type: 'a', targetRef: 'k:ns/a_b' },
      { type: 'a', targetRef: 'k:ns/ab' },
      { type: 'b', targetRef: 'k:ns/x' },
    ]);
  },
);

it.each(databases.eachSupportedId())(
  'writes the search document along with the search rows for %p',
  async databaseId => {
    const knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
    const logger = mockServices.logger.mock();

    await knex<DbRefreshStateRow>('refresh_state').insert({
      entity_id: 'my-id',
      entity_ref: 'component:default/n',
      unprocessed_entity: JSON.stringify({}),
      processed_entity: JSON.stringify({
        apiVersion: 'a',
        kind: 'Component',
        metadata: { name: 'n', namespace: 'default' },
        spec: { type: 'service', 'key\ud800': 'value\udc00🚀' },
      }),
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await markForStitching({ knex, entityRefs: ['component:default/n'] });
    await performStitching({
      knex,
      logger,
      ...(await getStitchClaim(knex, 'component:default/n')),
      writeSearchDocuments: true,
    });

    const isPostgres = databaseId.startsWith('POSTGRES');
    await expect(knex.schema.hasTable('search_documents')).resolves.toBe(
      isPostgres,
    );
    const searchRows = await knex('search').where('entity_id', 'my-id');
    const [{ hash }] = await knex('final_entities').where('entity_id', 'my-id');
    const documents = isPostgres ? await knex('search_documents') : [];
    expect(documents).toEqual(
      isPostgres ? [buildEntityDocument('my-id', hash, searchRows)] : [],
    );
    expect(documents[0]?.doc['spec.key\ufffd']).toEqual(
      isPostgres ? ['value\ufffd🚀'] : undefined,
    );
  },
);

it.each(
  databases.eachSupportedId().filter(([id]) => id.startsWith('POSTGRES')),
)(
  'never replaces a search document of a newer format, for %p',
  async databaseId => {
    const knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
    const logger = mockServices.logger.mock();

    await knex<DbRefreshStateRow>('refresh_state').insert({
      entity_id: 'my-id',
      entity_ref: 'component:default/n',
      unprocessed_entity: JSON.stringify({}),
      processed_entity: JSON.stringify({
        apiVersion: 'a',
        kind: 'Component',
        metadata: { name: 'n', namespace: 'default' },
        spec: { type: 'service' },
      }),
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await markForStitching({ knex, entityRefs: ['component:default/n'] });
    await performStitching({
      knex,
      logger,
      ...(await getStitchClaim(knex, 'component:default/n')),
      writeSearchDocuments: true,
    });

    // As if a newer version of the catalog had rewritten it in a newer format
    await knex('search_documents')
      .where('entity_id', 'my-id')
      .update({ doc_version: 999, doc: JSON.stringify({ newer: true }) });

    const searchRows = await knex('search').where('entity_id', 'my-id');
    const [{ hash }] = await knex('final_entities').where('entity_id', 'my-id');
    await knex.transaction(tx =>
      writeSearchDocument(tx, 'my-id', hash, searchRows),
    );

    const [document] = await knex('search_documents');
    expect(document.doc_version).toBe(999);
    expect(document.doc).toEqual({ newer: true });
  },
);

it.each(databases.eachSupportedId())(
  'writes no search document unless enabled, for %p',
  async databaseId => {
    const knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
    const logger = mockServices.logger.mock();

    await knex<DbRefreshStateRow>('refresh_state').insert({
      entity_id: 'my-id',
      entity_ref: 'component:default/n',
      unprocessed_entity: JSON.stringify({}),
      processed_entity: JSON.stringify({
        apiVersion: 'a',
        kind: 'Component',
        metadata: { name: 'n', namespace: 'default' },
        spec: { type: 'service' },
      }),
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await markForStitching({ knex, entityRefs: ['component:default/n'] });
    await performStitching({
      knex,
      logger,
      ...(await getStitchClaim(knex, 'component:default/n')),
    });

    await expect(knex('search')).resolves.not.toHaveLength(0);
    const documents = databaseId.startsWith('POSTGRES')
      ? await knex('search_documents')
      : [];
    expect(documents).toEqual([]);
  },
);

it.each(databases.eachSupportedId())(
  'runs the happy path for %p',
  async databaseId => {
    const knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
    const logger = mockServices.logger.mock();

    let entities: DbFinalEntitiesRow[];
    let entity: Entity;
    const generationQueries: string[] = [];
    const trackGeneration = (query: { sql: string }) => {
      if (query.sql.includes('catalog_generation_counter')) {
        generationQueries.push(query.sql);
      }
    };
    knex.on('query', trackGeneration);

    await knex<DbRefreshStateRow>('refresh_state').insert([
      {
        entity_id: 'my-id',
        entity_ref: 'k:ns/n',
        unprocessed_entity: JSON.stringify({}),
        processed_entity: JSON.stringify({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'n',
            namespace: 'ns',
          },
          spec: {
            k: 'v',
          },
        }),
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
    ]);
    await knex<DbRefreshStateReferencesRow>('refresh_state_references').insert([
      { source_key: 'a', target_entity_ref: 'k:ns/n' },
    ]);
    await knex<DbRelationsRow>('relations').insert([
      {
        originating_entity_id: 'my-id',
        source_entity_ref: 'k:ns/n',
        type: 'looksAt',
        target_entity_ref: 'k:ns/other',
      },
      // handles and ignores duplicates
      {
        originating_entity_id: 'my-id',
        source_entity_ref: 'k:ns/n',
        type: 'looksAt',
        target_entity_ref: 'k:ns/other',
      },
    ]);

    await markForStitching({
      knex,
      entityRefs: ['k:ns/n'],
    });

    await performStitching({
      knex,
      logger,
      ...(await getStitchClaim(knex, 'k:ns/n')),
    });

    entities = await knex<DbFinalEntitiesRow>('final_entities');

    expect(entities.length).toBe(1);
    entity = JSON.parse(entities[0].final_entity!);
    expect(entity).toEqual({
      relations: [
        {
          type: 'looksAt',
          targetRef: 'k:ns/other',
        },
      ],
      apiVersion: 'a',
      kind: 'k',
      metadata: {
        name: 'n',
        namespace: 'ns',
        etag: expect.any(String),
        uid: 'my-id',
      },
      spec: {
        k: 'v',
      },
    });

    expect(entity.metadata.etag).toEqual(entities[0].hash);
    const last_updated_at = entities[0].last_updated_at;
    expect(last_updated_at).not.toBeNull();
    const firstHash = entities[0].hash;
    knex.removeListener('query', trackGeneration);
    // PostgreSQL allocates in its commit-time trigger, so the application
    // never touches the counter there; elsewhere it updates and reads it.
    expect(generationQueries).toHaveLength(
      databaseId.startsWith('POSTGRES') ? 0 : 2,
    );
    expect(String((await knex('final_entities').first()).generation)).toBe('1');

    const search = await knex<DbSearchRow>('search');
    expect(search).toEqual(
      expect.arrayContaining([
        {
          entity_id: 'my-id',
          key: 'relations.looksat',
          original_value: 'k:ns/other',
          value: 'k:ns/other',
        },
        {
          entity_id: 'my-id',
          key: 'apiversion',
          original_value: 'a',
          value: 'a',
        },
        {
          entity_id: 'my-id',
          key: 'kind',
          original_value: 'k',
          value: 'k',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.name',
          original_value: 'n',
          value: 'n',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.namespace',
          original_value: 'ns',
          value: 'ns',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.uid',
          original_value: 'my-id',
          value: 'my-id',
        },
        {
          entity_id: 'my-id',
          key: 'spec.k',
          original_value: 'v',
          value: 'v',
        },
      ]),
    );

    // Re-stitch without any changes
    await markForStitching({
      knex,
      entityRefs: ['k:ns/n'],
    });

    await performStitching({
      knex,
      logger,
      ...(await getStitchClaim(knex, 'k:ns/n')),
    });

    entities = await knex<DbFinalEntitiesRow>('final_entities');
    expect(entities.length).toBe(1);
    entity = JSON.parse(entities[0].final_entity!);
    expect(entities[0].hash).toEqual(firstHash);
    expect(String((await knex('final_entities').first()).generation)).toBe('1');
    expect(entity.metadata.etag).toEqual(firstHash);

    // Now add one more relation and re-stitch
    await knex<DbRelationsRow>('relations').insert([
      {
        originating_entity_id: 'my-id',
        source_entity_ref: 'k:ns/n',
        type: 'looksAt',
        target_entity_ref: 'k:ns/third',
      },
    ]);

    await markForStitching({
      knex,
      entityRefs: ['k:ns/n'],
    });

    await performStitching({
      knex,
      logger,
      ...(await getStitchClaim(knex, 'k:ns/n')),
    });

    entities = await knex<DbFinalEntitiesRow>('final_entities');

    expect(String((await knex('final_entities').first()).generation)).toBe('2');

    expect(entities.length).toBe(1);
    entity = JSON.parse(entities[0].final_entity!);
    expect(entity).toEqual({
      relations: expect.arrayContaining([
        {
          type: 'looksAt',
          targetRef: 'k:ns/other',
        },
        {
          type: 'looksAt',
          targetRef: 'k:ns/third',
        },
      ]),
      apiVersion: 'a',
      kind: 'k',
      metadata: {
        name: 'n',
        namespace: 'ns',
        etag: expect.any(String),
        uid: 'my-id',
      },
      spec: {
        k: 'v',
      },
    });

    expect(entities[0].hash).not.toEqual(firstHash);
    expect(entities[0].hash).toEqual(entity.metadata.etag);

    expect(await knex<DbSearchRow>('search')).toEqual(
      expect.arrayContaining([
        {
          entity_id: 'my-id',
          key: 'relations.looksat',
          original_value: 'k:ns/other',
          value: 'k:ns/other',
        },
        {
          entity_id: 'my-id',
          key: 'relations.looksat',
          original_value: 'k:ns/third',
          value: 'k:ns/third',
        },
        {
          entity_id: 'my-id',
          key: 'apiversion',
          original_value: 'a',
          value: 'a',
        },
        {
          entity_id: 'my-id',
          key: 'kind',
          original_value: 'k',
          value: 'k',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.name',
          original_value: 'n',
          value: 'n',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.namespace',
          original_value: 'ns',
          value: 'ns',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.uid',
          original_value: 'my-id',
          value: 'my-id',
        },
        {
          entity_id: 'my-id',
          key: 'spec.k',
          original_value: 'v',
          value: 'v',
        },
      ]),
    );
  },
);

describe.each(databases.eachSupportedId())(
  'performStitching edge cases, %p',
  databaseId => {
    if (databaseId.startsWith('POSTGRES') || databaseId === 'MYSQL_8') {
      it.each(['retry', 'superseded', 'exhausted'] as const)(
        'handles a publication deadlock when %s',
        async outcome => {
          const knex = await databases.init(databaseId);
          await applyDatabaseMigrations(knex);
          await knex<DbRefreshStateRow>('refresh_state').insert({
            entity_id: 'my-id',
            entity_ref: 'k:ns/n',
            unprocessed_entity: '{}',
            processed_entity: JSON.stringify({
              apiVersion: 'a',
              kind: 'k',
              metadata: { name: 'n', namespace: 'ns' },
            }),
            errors: '[]',
            next_update_at: knex.fn.now(),
            last_discovery_at: knex.fn.now(),
          });
          await markForStitching({ knex, entityRefs: ['k:ns/n'] });
          const [claim] = await getDeferredStitchableEntities({
            knex,
            batchSize: 1,
            stitchTimeout: { minutes: 1 },
          });
          const queued = await knex('stitch_queue');
          const actual =
            jest.requireActual<typeof import('./syncSearchRows')>(
              './syncSearchRows',
            ).syncSearchRows;
          let attempts = 0;
          syncSearchRowsMock.mockImplementation(async (...args) => {
            await actual(...args);
            attempts++;
            if (attempts === 1 || outcome === 'exhausted') {
              if (outcome === 'superseded') {
                await markForStitching({ knex, entityRefs: ['k:ns/n'] });
              }
              // Fail after both real writes to verify the entire publication
              // rolls back before retry, rather than only search synchronization.
              throw Object.assign(new Error('publication deadlock'), {
                code: '40P01',
                errno: 1213,
              });
            }
          });
          try {
            const publication = await performStitching({
              knex,
              logger: mockServices.logger.mock(),
              ...claim,
            }).then(
              result => ({ result }),
              error => ({ error: error.message }),
            );
            expect(publication).toEqual(
              outcome === 'exhausted'
                ? { error: 'publication deadlock' }
                : { result: outcome === 'retry' ? 'changed' : 'abandoned' },
            );
            expect(attempts).toBe(
              { exhausted: 4, retry: 2, superseded: 1 }[outcome],
            );
            expect(await knex('final_entities')).toHaveLength(
              outcome === 'retry' ? 1 : 0,
            );
            await expect(
              knex('search').where('key', 'metadata.name'),
            ).resolves.toEqual(
              outcome === 'retry'
                ? [
                    {
                      entity_id: 'my-id',
                      key: 'metadata.name',
                      value: 'n',
                      original_value: 'n',
                    },
                  ]
                : [],
            );
            expect((await knex('search')).length > 0).toBe(outcome === 'retry');
            const remaining = await knex('stitch_queue');
            expect(remaining).toHaveLength(outcome === 'retry' ? 0 : 1);
            expect(remaining[0]?.stitch_ticket === claim.stitchTicket).toBe(
              outcome === 'exhausted',
            );
            expect(remaining[0]?.next_stitch_at).toEqual(
              {
                exhausted: queued[0].next_stitch_at,
                superseded: expect.anything(),
                retry: undefined,
              }[outcome],
            );
            const followUps = await getDeferredStitchableEntities({
              knex,
              batchSize: 1,
              stitchTimeout: { minutes: 1 },
            });
            expect(followUps.map(item => item.entityRef)).toEqual(
              outcome === 'superseded' ? ['k:ns/n'] : [],
            );
            expect(followUps[0]?.stitchTicket).not.toBe(claim.stitchTicket);
          } finally {
            syncSearchRowsMock.mockImplementation(actual);
          }
        },
      );

      it.each(['update', 'revive', 'insert'] as const)(
        'makes a deletion wait for an in-flight %s, then tombstones it',
        async publicationKind => {
          const knex = await databases.init(databaseId);
          await applyDatabaseMigrations(knex);
          const logger = mockServices.logger.mock();
          const entity = {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n', namespace: 'ns' },
            spec: { old: 'value' },
          };
          await knex<DbRefreshStateRow>('refresh_state').insert({
            entity_id: 'my-id',
            entity_ref: 'k:ns/n',
            unprocessed_entity: '{}',
            processed_entity: JSON.stringify(entity),
            errors: '[]',
            next_update_at: knex.fn.now(),
            last_discovery_at: knex.fn.now(),
          });
          if (publicationKind === 'update') {
            await markForStitching({ knex, entityRefs: ['k:ns/n'] });
            await performStitching({
              knex,
              logger,
              ...(await getStitchClaim(knex, 'k:ns/n')),
            });
            await knex<DbRefreshStateRow>('refresh_state').update({
              processed_entity: JSON.stringify({
                ...entity,
                spec: { new: 'value' },
              }),
            });
          } else if (publicationKind === 'revive') {
            await knex<DbFinalEntitiesRow>('final_entities').insert({
              entity_id: 'old-id',
              entity_ref: 'k:ns/n',
              hash: '',
              final_entity: null,
              deleted_at: knex.fn.now(),
            });
          }
          await markForStitching({ knex, entityRefs: ['k:ns/n'] });
          const [claim] = await getDeferredStitchableEntities({
            knex,
            batchSize: 1,
            stitchTimeout: { minutes: 1 },
          });

          const deletion = await knex.transaction();
          const actualSync =
            jest.requireActual<typeof import('./syncSearchRows')>(
              './syncSearchRows',
            ).syncSearchRows;
          let deleting: Promise<number> | undefined;
          try {
            syncSearchRowsMock.mockImplementationOnce(
              async (tx, id, entries) => {
                // The publication has written its body and passed its
                // ownership checks. Deleting the candidate now must wait,
                // since a stitch for the deletion would otherwise see the
                // old state, and settle before this body is committed.
                // Commit as soon as the deletion gets through, like an
                // independent client would. The publication's settlement
                // waits for the queue row that the deletion's trigger updates.
                deleting = Promise.resolve(
                  deletion('refresh_state')
                    .where('entity_id', 'my-id')
                    .delete(),
                ).then(async count => {
                  await deletion.commit();
                  return count;
                });
                await expectStillWaiting(deleting, knex, databaseId);
                await actualSync(tx, id, entries);
              },
            );
            await expect(
              performStitching({ knex, logger, ...claim }),
            ).resolves.toBe('changed');
            await expect(deleting).resolves.toBe(1);
          } finally {
            syncSearchRowsMock.mockReset().mockImplementation(actualSync);
            if (!deletion.isCompleted()) await deletion.rollback();
          }

          const [published] = await knex<DbFinalEntitiesRow>('final_entities');
          expect(published.entity_id).toBe(
            publicationKind === 'revive' ? 'old-id' : 'my-id',
          );
          expect(JSON.parse(published.final_entity!).metadata.uid).toBe(
            'my-id',
          );

          // The deletion's request outlives the publication's claim. It keeps
          // that claim's lease, and is stitched once the lease runs out.
          const queue = await knex<DbStitchQueueRow>('stitch_queue');
          expect(queue.map(row => row.entity_ref)).toEqual(['k:ns/n']);
          expect(queue[0].stitch_ticket).not.toBe(claim.stitchTicket);
          await knex('stitch_queue').update({
            next_stitch_at: '2000-01-01 00:00:00',
          });
          await expect(
            performStitching({
              knex,
              logger,
              ...(await getStitchClaim(knex, 'k:ns/n')),
            }),
          ).resolves.toBe('changed');
          const [tombstone] = await knex<DbFinalEntitiesRow>('final_entities');
          expect(tombstone.final_entity).toBeNull();
          expect(await knex('stitch_queue')).toEqual([]);
        },
      );

      it('abandons a publication whose candidate is deleted before it is locked', async () => {
        const knex = await databases.init(databaseId);
        await applyDatabaseMigrations(knex);
        const logger = mockServices.logger.mock();
        await knex<DbRefreshStateRow>('refresh_state').insert({
          entity_id: 'my-id',
          entity_ref: 'k:ns/n',
          unprocessed_entity: '{}',
          processed_entity: JSON.stringify({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n', namespace: 'ns' },
          }),
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        });
        await markForStitching({ knex, entityRefs: ['k:ns/n'] });
        const [claim] = await getDeferredStitchableEntities({
          knex,
          batchSize: 1,
          stitchTimeout: { minutes: 1 },
        });

        // Hold the candidate, so that the publication reads it but then
        // waits to lock it, and delete it meanwhile
        const deletion = await knex.transaction();
        let stitching: Promise<string> | undefined;
        try {
          await deletion('refresh_state')
            .where('entity_id', 'my-id')
            .forUpdate()
            .select('entity_id');
          stitching = performStitching({ knex, logger, ...claim });
          await expectStillWaiting(stitching, knex, databaseId);
          await deletion('refresh_state').where('entity_id', 'my-id').delete();
          await deletion.commit();
          await expect(stitching).resolves.toBe('abandoned');
        } finally {
          if (!deletion.isCompleted()) await deletion.rollback();
          if (stitching) await stitching.catch(() => {});
        }

        expect(await knex('final_entities')).toEqual([]);
        expect(await knex('search')).toEqual([]);
        await knex('stitch_queue').update({
          next_stitch_at: '2000-01-01 00:00:00',
        });
        await expect(
          performStitching({
            knex,
            logger,
            ...(await getStitchClaim(knex, 'k:ns/n')),
          }),
        ).resolves.toBe('abandoned');
        expect(await knex('stitch_queue')).toEqual([]);
      });
    }
    if (databaseId.startsWith('POSTGRES')) {
      it('rolls back body, search, and counter when generation assignment fails', async () => {
        const knex = await databases.init(databaseId);
        await applyDatabaseMigrations(knex);
        const entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n', namespace: 'ns' },
        };
        await knex('refresh_state').insert({
          entity_id: 'my-id',
          entity_ref: 'k:ns/n',
          unprocessed_entity: '{}',
          processed_entity: JSON.stringify(entity),
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        });
        const logger = mockServices.logger.mock();
        await markForStitching({ knex, entityRefs: ['k:ns/n'] });
        await performStitching({
          knex,
          logger,
          ...(await getStitchClaim(knex, 'k:ns/n')),
        });
        const finalBefore = await knex('final_entities');
        const searchBefore = await knex('search');
        const counterBefore = await knex('catalog_generation_counter');
        await knex('refresh_state').update({
          processed_entity: JSON.stringify({
            ...entity,
            spec: { changed: true },
          }),
        });
        await markForStitching({ knex, entityRefs: ['k:ns/n'] });
        const claim = await getStitchClaim(knex, 'k:ns/n');
        const queueBefore = await knex('stitch_queue');
        await knex.raw(`
          CREATE FUNCTION reject_generation_assignment() RETURNS trigger
          LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'generation write failed'; END $$;
          CREATE TRIGGER reject_generation_assignment BEFORE UPDATE OF generation ON final_entities
          FOR EACH ROW EXECUTE FUNCTION reject_generation_assignment()
        `);
        try {
          await expect(
            performStitching({ knex, logger, ...claim }),
          ).rejects.toThrow('generation write failed');
          expect(await knex('final_entities')).toEqual(finalBefore);
          expect(await knex('search')).toEqual(searchBefore);
          expect(await knex('catalog_generation_counter')).toEqual(
            counterBefore,
          );
          // The queued work survives with its claim intact; only the failed
          // attempt is recorded.
          expect(await knex('stitch_queue')).toEqual(
            queueBefore.map(row => ({
              ...row,
              failure_count: row.failure_count + 1,
            })),
          );
        } finally {
          await knex.raw(
            'DROP TRIGGER reject_generation_assignment ON final_entities',
          );
          await knex.raw('DROP FUNCTION reject_generation_assignment()');
        }
        await expect(
          performStitching({
            knex,
            logger,
            ...(await getStitchClaim(knex, 'k:ns/n')),
          }),
        ).resolves.toBe('changed');
        expect(String((await knex('final_entities').first()).generation)).toBe(
          '2',
        );
      });

      it.each([
        ['insert', 'completed successor', ['fresh']],
        ['update', 'completed successor', ['fresh']],
        ['insert', 'old-worker reclaim', []],
        ['update', 'old-worker reclaim', ['initial']],
      ] as const)(
        'rolls back a stale %s after a %s during the publication statement',
        async (publicationKind, supersession, expectedDescriptions) => {
          const knex = await databases.init(databaseId);
          await applyDatabaseMigrations(knex);
          const logger = mockServices.logger.mock();
          const entityRef = 'k:ns/n';
          const entity = {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n', namespace: 'ns', description: 'initial' },
          };
          await knex<DbRefreshStateRow>('refresh_state').insert({
            entity_id: 'my-id',
            entity_ref: entityRef,
            unprocessed_entity: '{}',
            processed_entity: JSON.stringify(entity),
            errors: '[]',
            next_update_at: knex.fn.now(),
            last_discovery_at: knex.fn.now(),
          });
          if (publicationKind === 'update') {
            await markForStitching({ knex, entityRefs: [entityRef] });
            await performStitching({
              knex,
              logger,
              ...(await getStitchClaim(knex, entityRef)),
            });
          }
          await knex('refresh_state').update({
            processed_entity: JSON.stringify({
              ...entity,
              metadata: { ...entity.metadata, description: 'stale' },
            }),
          });
          await markForStitching({ knex, entityRefs: [entityRef] });
          const [claim] = await getDeferredStitchableEntities({
            knex,
            batchSize: 1,
            stitchTimeout: { seconds: 0 },
          });
          // Pause only the stale INSERT after its statement snapshot is taken,
          // before it acquires the final-row lock. Successor writes remain free.
          await knex.raw(`
            CREATE FUNCTION pause_stale_publication() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
              IF NEW.final_entity::jsonb #>> '{metadata,description}' = 'stale' THEN
                PERFORM pg_advisory_xact_lock(841721);
              END IF;
              RETURN NEW;
            END $$
          `);
          await knex.raw(`
            CREATE TRIGGER pause_stale_publication BEFORE INSERT ON final_entities
            FOR EACH ROW EXECUTE FUNCTION pause_stale_publication()
          `);
          const gate = await knex.transaction();
          let stale: Promise<string> | undefined;
          let successorTicket: string | undefined;
          let successorResult: string | undefined;
          let successorPublication: Promise<string> | undefined;
          try {
            await gate.raw('SELECT pg_advisory_xact_lock(841721)');
            stale = performStitching({ knex, logger, ...claim });
            void stale.catch(() => {});
            const deadline = Date.now() + 5_000;
            for (;;) {
              const {
                rows: [{ paused }],
              } = await knex.raw(`
                SELECT EXISTS (
                  SELECT 1 FROM pg_locks
                  WHERE locktype = 'advisory' AND classid = 0
                    AND objid = 841721 AND NOT granted
                    AND database = (
                      SELECT oid FROM pg_database WHERE datname = current_database()
                    )
                ) AS paused
              `);
              if (paused) break;
              if (Date.now() >= deadline) {
                throw new Error('Stale publication did not reach the barrier');
              }
              await new Promise(resolve => setTimeout(resolve, 10));
            }
            if (supersession === 'completed successor') {
              await knex('refresh_state').update({
                processed_entity: JSON.stringify({
                  ...entity,
                  metadata: { ...entity.metadata, description: 'fresh' },
                }),
              });
              const [successor] = await knex.transaction(async tx => {
                await tx.raw("SET LOCAL statement_timeout = '2s'");
                return getDeferredStitchableEntities({
                  knex: tx,
                  batchSize: 1,
                  stitchTimeout: { minutes: 1 },
                });
              });
              successorTicket = successor.stitchTicket;
              successorPublication = performStitching({
                knex,
                logger,
                ...successor,
              });
              let timer: ReturnType<typeof setTimeout> | undefined;
              try {
                successorResult = await Promise.race([
                  successorPublication,
                  new Promise<never>((_, reject) => {
                    timer = setTimeout(
                      () => reject(new Error('Successor publication blocked')),
                      5_000,
                    );
                  }),
                ]);
              } finally {
                clearTimeout(timer);
              }
            } else {
              // Old workers replace only the lease, so a ticket-only
              // post-write check would still let this stale attempt commit.
              await knex('stitch_queue').update({
                next_stitch_at: '2099-01-01 00:00:00',
              });
            }
            const finalBefore = await knex('final_entities');
            const searchBefore = await knex('search');
            const queueBefore = await knex('stitch_queue');
            const counterBefore = await knex('catalog_generation_counter');
            expect(successorTicket).not.toBe(claim.stitchTicket);
            expect(successorResult).toBe(
              supersession === 'completed successor' ? 'changed' : undefined,
            );
            expect(queueBefore.map(row => row.stitch_ticket)).toEqual(
              supersession === 'completed successor'
                ? []
                : [claim.stitchTicket],
            );
            expect(
              finalBefore.map(
                row => JSON.parse(row.final_entity).metadata.description,
              ),
            ).toEqual(expectedDescriptions);
            await gate.commit();
            await expect(stale).resolves.toBe('abandoned');
            await expect(knex('final_entities')).resolves.toEqual(finalBefore);
            await expect(knex('search')).resolves.toEqual(searchBefore);
            await expect(knex('stitch_queue')).resolves.toEqual(queueBefore);
            await expect(knex('catalog_generation_counter')).resolves.toEqual(
              counterBefore,
            );
          } finally {
            if (!gate.isCompleted()) await gate.rollback();
            if (stale) await stale.catch(() => {});
            if (successorPublication)
              await successorPublication.catch(() => {});
            await knex.raw(
              'DROP TRIGGER pause_stale_publication ON final_entities',
            );
            await knex.raw('DROP FUNCTION pause_stale_publication()');
          }
        },
      );
    }

    it('tombstones deleted entities and keeps the slot across re-creation', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      const logger = mockServices.logger.mock();
      const entity = {
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n', namespace: 'ns' },
        spec: { same: 'value' },
      };
      const insertCandidate = (id: string, processed = true) =>
        knex<DbRefreshStateRow>('refresh_state').insert({
          entity_id: id,
          entity_ref: 'k:ns/n',
          unprocessed_entity: '{}',
          processed_entity: processed ? JSON.stringify(entity) : undefined,
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        });
      const stitch = async () =>
        performStitching({
          knex,
          logger,
          ...(await getStitchClaim(knex, 'k:ns/n')),
        });
      const readFinal = async () => {
        const [row] = await knex<DbFinalEntitiesRow>('final_entities');
        return {
          slotId: row.entity_id,
          uid: row.final_entity
            ? JSON.parse(row.final_entity).metadata.uid
            : undefined,
          winner: row.winner_candidate_id,
          live: row.final_entity !== null,
          deleted: row.deleted_at !== null,
          generation: Number(row.generation),
        };
      };
      const readUidSearch = () =>
        knex<DbSearchRow>('search')
          .where('key', 'metadata.uid')
          .select('entity_id', 'value');

      await insertCandidate('first');
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      await expect(stitch()).resolves.toBe('changed');
      const published = await readFinal();
      expect(published).toEqual({
        slotId: 'first',
        uid: 'first',
        winner: 'first',
        live: true,
        deleted: false,
        generation: expect.any(Number),
      });

      // The trigger requests reconciliation; the stitcher writes the
      // tombstone and gives it its own generation.
      await knex('refresh_state').where('entity_id', 'first').delete();
      expect(await knex('stitch_queue').pluck('entity_ref')).toEqual([
        'k:ns/n',
      ]);
      await expect(stitch()).resolves.toBe('changed');
      const tombstone = await readFinal();
      expect(tombstone).toEqual({
        slotId: 'first',
        uid: undefined,
        winner: null,
        live: false,
        deleted: true,
        generation: expect.any(Number),
      });
      expect(tombstone.generation).toBeGreaterThan(published.generation);
      expect(await knex('search')).toEqual([]);

      // Reconciling a tombstone again is quiet.
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      await expect(stitch()).resolves.toBe('abandoned');
      expect(await readFinal()).toEqual(tombstone);

      // Re-creation revives the same slot with the new candidate's UID,
      // even though the content is identical.
      await insertCandidate('second');
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      await expect(stitch()).resolves.toBe('changed');
      const revived = await readFinal();
      expect(revived).toEqual({
        slotId: 'first',
        uid: 'second',
        winner: 'second',
        live: true,
        deleted: false,
        generation: expect.any(Number),
      });
      expect(revived.generation).toBeGreaterThan(tombstone.generation);
      expect(await readUidSearch()).toEqual([
        { entity_id: 'first', value: 'second' },
      ]);

      // Deleting and re-creating before any stitch runs still publishes the
      // newest UID, and the result is stable afterwards.
      await knex('refresh_state').where('entity_id', 'second').delete();
      await insertCandidate('third');
      await expect(stitch()).resolves.toBe('changed');
      expect(await readFinal()).toEqual(
        expect.objectContaining({
          slotId: 'first',
          uid: 'third',
          winner: 'third',
        }),
      );
      expect(await readUidSearch()).toEqual([
        { entity_id: 'first', value: 'third' },
      ]);
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      await expect(stitch()).resolves.toBe('unchanged');

      // A re-created candidate that is not yet processed must not leave its
      // predecessor's body published in the meantime.
      await knex('refresh_state').where('entity_id', 'third').delete();
      await insertCandidate('fourth', false);
      await expect(stitch()).resolves.toBe('changed');
      expect(await readFinal()).toEqual(
        expect.objectContaining({ slotId: 'first', live: false, winner: null }),
      );
      await knex('refresh_state')
        .where('entity_id', 'fourth')
        .update({ processed_entity: JSON.stringify(entity) });
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      await expect(stitch()).resolves.toBe('changed');
      expect(await readFinal()).toEqual(
        expect.objectContaining({
          slotId: 'first',
          uid: 'fourth',
          winner: 'fourth',
          live: true,
        }),
      );
    });

    it('does not tombstone with a claim that a newer request superseded', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      const logger = mockServices.logger.mock();
      await knex<DbRefreshStateRow>('refresh_state').insert({
        entity_id: 'my-id',
        entity_ref: 'k:ns/n',
        unprocessed_entity: '{}',
        processed_entity: JSON.stringify({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n', namespace: 'ns' },
        }),
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      });
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      await performStitching({
        knex,
        logger,
        ...(await getStitchClaim(knex, 'k:ns/n')),
      });

      await knex('refresh_state').where('entity_id', 'my-id').delete();
      const staleClaim = await getStitchClaim(knex, 'k:ns/n');
      // A newer request, such as from the entity being created again.
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });

      await expect(
        performStitching({ knex, logger, ...staleClaim }),
      ).resolves.toBe('abandoned');
      const [unchanged] = await knex<DbFinalEntitiesRow>('final_entities');
      expect(unchanged.final_entity).not.toBeNull();

      await expect(
        performStitching({
          knex,
          logger,
          ...(await getStitchClaim(knex, 'k:ns/n')),
        }),
      ).resolves.toBe('changed');
      const [tombstone] = await knex<DbFinalEntitiesRow>('final_entities');
      expect(tombstone.final_entity).toBeNull();
      expect(Number(tombstone.generation)).toBeGreaterThan(
        Number(unchanged.generation),
      );
    });

    it('retains failed work for a fenced retry and settles unprocessed work', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await knex<DbRefreshStateRow>('refresh_state').insert({
        entity_id: 'my-id',
        entity_ref: 'k:ns/n',
        unprocessed_entity: '{}',
        processed_entity: '{invalid json',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      });
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      const [claim] = await getDeferredStitchableEntities({
        knex,
        batchSize: 1,
        stitchTimeout: { seconds: 0 },
      });
      const before = await knex('stitch_queue');
      const logger = mockServices.logger.mock();
      await expect(
        performStitching({ knex, logger, ...claim }),
      ).rejects.toThrow(SyntaxError);
      const failed = await knex('stitch_queue');
      expect(failed).toEqual([{ ...before[0], failure_count: 1 }]);
      await expect(knex('final_entities')).resolves.toEqual([]);
      await expect(knex('search')).resolves.toEqual([]);
      const [retry] = await getDeferredStitchableEntities({
        knex,
        batchSize: 1,
        stitchTimeout: { minutes: 1 },
      });
      expect(retry.stitchTicket).not.toBe(claim.stitchTicket);
      const successor = await knex('stitch_queue').first();
      await expect(
        performStitching({ knex, logger, ...claim }),
      ).rejects.toThrow(SyntaxError);
      expect(await knex('stitch_queue').first()).toEqual(successor);
      await markForStitching({ knex, entityIds: ['my-id'] });
      expect((await knex('stitch_queue').first()).failure_count).toBe(0);
      await expect(
        performStitching({ knex, logger, ...retry }),
      ).rejects.toThrow(SyntaxError);
      const [fresh] = await getDeferredStitchableEntities({
        knex,
        batchSize: 1,
        stitchTimeout: { minutes: 1 },
      });
      expect(fresh).toBeDefined();
      await knex('refresh_state')
        .where('entity_id', 'my-id')
        .update({ processed_entity: null });
      await expect(performStitching({ knex, logger, ...fresh })).resolves.toBe(
        'abandoned',
      );
      await expect(knex('stitch_queue')).resolves.toEqual([]);
      await expect(knex('final_entities')).resolves.toEqual([]);
    });

    it('stitches when final_entities row already exists', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);

      await knex<DbRefreshStateRow>('refresh_state').insert([
        {
          entity_id: 'my-id',
          entity_ref: 'k:ns/n',
          unprocessed_entity: JSON.stringify({}),
          processed_entity: JSON.stringify({
            apiVersion: 'a',
            kind: 'k',
            metadata: {
              name: 'n',
              namespace: 'ns',
            },
            spec: {
              k: 'v',
            },
          }),
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        },
      ]);
      await knex<DbFinalEntitiesRow>('final_entities').insert([
        {
          entity_id: 'my-id',
          entity_ref: 'k:ns/n',
          hash: '',
          final_entity: JSON.stringify({}),
        },
      ]);

      await markForStitching({ knex, entityRefs: ['k:ns/n'] });

      const stitchLogger = mockServices.logger.mock();
      await expect(
        performStitching({
          knex,
          logger: stitchLogger,
          ...(await getStitchClaim(knex, 'k:ns/n')),
        }),
      ).resolves.toBe('changed');

      const entities = await knex<DbFinalEntitiesRow>('final_entities');
      expect(entities.length).toBe(1);
      expect(entities[0].hash).not.toBe('');
      expect(entities[0].final_entity).toBeDefined();
    });

    it('rejects a stale stitch ticket without overwriting', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);

      await knex<DbRefreshStateRow>('refresh_state').insert([
        {
          entity_id: 'my-id',
          entity_ref: 'k:ns/n',
          unprocessed_entity: JSON.stringify({}),
          processed_entity: JSON.stringify({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n', namespace: 'ns' },
            spec: { original: true },
          }),
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        },
      ]);

      // First stitch: create the final_entities row with a valid ticket
      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      const validClaim = await getStitchClaim(knex, 'k:ns/n');

      const result1 = await performStitching({
        knex,
        logger: mockServices.logger.mock(),
        ...validClaim,
      });
      expect(result1).toBe('changed');

      const afterFirst = await knex<DbFinalEntitiesRow>('final_entities');
      expect(afterFirst).toHaveLength(1);
      const firstHash = afterFirst[0].hash;

      // Now change the processed entity and mark for stitching again
      await knex<DbRefreshStateRow>('refresh_state')
        .where('entity_id', 'my-id')
        .update({
          processed_entity: JSON.stringify({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n', namespace: 'ns' },
            spec: { original: false, stale: true },
          }),
        });

      await markForStitching({ knex, entityRefs: ['k:ns/n'] });
      const freshClaim = await getStitchClaim(knex, 'k:ns/n');

      // Attempt to stitch with a WRONG ticket (simulating a stale worker)
      const result2 = await performStitching({
        knex,
        logger: mockServices.logger.mock(),
        ...freshClaim,
        stitchTicket: 'stale-ticket-that-does-not-match',
      });
      expect(result2).toBe('abandoned');

      // The final_entities row should still have the FIRST hash,
      // not be overwritten by the stale worker
      const afterStale = await knex<DbFinalEntitiesRow>('final_entities');
      expect(afterStale).toHaveLength(1);
      expect(afterStale[0].hash).toBe(firstHash);

      // Abandonment made the row due again. Claim a fresh lease rather than
      // reusing the lease that the previous completion has already settled.
      const result3 = await performStitching({
        knex,
        logger: mockServices.logger.mock(),
        ...(await getStitchClaim(knex, 'k:ns/n')),
      });
      expect(result3).toBe('changed');

      const afterFresh = await knex<DbFinalEntitiesRow>('final_entities');
      expect(afterFresh).toHaveLength(1);
      expect(afterFresh[0].hash).not.toBe(firstHash);
      const freshEntity = JSON.parse(afterFresh[0].final_entity!);
      expect(freshEntity.spec).toEqual({ original: false, stale: true });
    });

    it('leaves nothing behind when the search index write fails', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);

      await knex<DbRefreshStateRow>('refresh_state').insert([
        {
          entity_id: 'my-id',
          entity_ref: 'k:ns/n',
          unprocessed_entity: JSON.stringify({}),
          processed_entity: JSON.stringify({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n', namespace: 'ns' },
            spec: { k: 'v' },
          }),
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        },
      ]);

      await markForStitching({ knex, entityRefs: ['k:ns/n'] });

      syncSearchRowsMock.mockRejectedValueOnce(
        new Error('connection terminated unexpectedly'),
      );

      await expect(
        performStitching({
          knex,
          logger: mockServices.logger.mock(),
          ...(await getStitchClaim(knex, 'k:ns/n')),
        }),
      ).rejects.toThrow('connection terminated unexpectedly');

      // Neither half of the write may survive. A final_entities row left
      // behind here is what makes the entity unrecoverable, because the
      // retry below would match its hash and skip the search index.
      expect(await knex<DbFinalEntitiesRow>('final_entities')).toEqual([]);
      expect(await knex<DbSearchRow>('search')).toEqual([]);
      expect(
        String((await knex('catalog_generation_counter').first()).generation),
      ).toBe('0');

      // The failure left the queue entry in place, so the entity can be
      // reclaimed and retried with a new ticket and lease.
      await expect(
        performStitching({
          knex,
          logger: mockServices.logger.mock(),
          ...(await getStitchClaim(knex, 'k:ns/n')),
        }),
      ).resolves.toBe('changed');

      const entities = await knex<DbFinalEntitiesRow>('final_entities');
      expect(entities).toHaveLength(1);
      expect(await knex<DbSearchRow>('search')).toEqual(
        expect.arrayContaining([
          {
            entity_id: 'my-id',
            key: 'metadata.name',
            original_value: 'n',
            value: 'n',
          },
          {
            entity_id: 'my-id',
            key: 'spec.k',
            original_value: 'v',
            value: 'v',
          },
        ]),
      );
    });
  },
);

async function getStitchClaim(knex: import('knex').Knex, entityRef: string) {
  const claims = await getDeferredStitchableEntities({
    knex,
    batchSize: 100,
    stitchTimeout: { seconds: 0 },
  });
  const claim = claims.find(item => item.entityRef === entityRef);
  if (!claim) throw new Error(`No claim for ${entityRef}`);
  return claim;
}

/**
 * Asserts that an operation is blocked on a lock: some query starts waiting,
 * and the operation is still unfinished a while later.
 */
async function expectStillWaiting(
  operation: Promise<unknown>,
  knex: import('knex').Knex,
  databaseId: string,
) {
  let finished = false;
  operation.then(
    () => {
      finished = true;
    },
    () => {
      finished = true;
    },
  );
  await waitForLockWait(knex, databaseId);
  await new Promise(resolve => setTimeout(resolve, 250));
  expect(finished).toBe(false);
}

/**
 * Waits until some transaction in this test's database is waiting for a lock.
 */
async function waitForLockWait(knex: import('knex').Knex, databaseId: string) {
  const deadline = Date.now() + 5_000;
  for (;;) {
    let waiting: number;
    if (databaseId.startsWith('POSTGRES')) {
      const { rows } = await knex.raw(`
        SELECT count(*) AS n FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'
      `);
      waiting = Number(rows[0].n);
    } else {
      // A locking primary key lookup can wait while it is still being
      // planned, before InnoDB lists its transaction as waiting. Every other
      // connection in these tests is idle, so any running query is blocked.
      const [rows] = await knex.raw(`
        SELECT count(*) AS n FROM information_schema.PROCESSLIST
        WHERE DB = DATABASE() AND COMMAND = 'Query' AND ID <> CONNECTION_ID()
      `);
      waiting = Number(rows[0].n);
    }
    if (waiting > 0) {
      return;
    }
    if (Date.now() >= deadline) {
      throw new Error('No transaction started waiting for a lock');
    }
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}
