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
  mockCredentials,
  mockServices,
  TestDatabases,
} from '@backstage/backend-test-utils';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { FilterPredicate } from '@backstage/filter-predicates';
import { Knex } from 'knex';
import { QueryEntitiesRequest } from '../catalog/types';
import { applyDatabaseMigrations } from '../database/migrations';
import { buildEntitySearch } from '../database/operations/stitcher/buildEntitySearch';
import {
  NO_VALUE,
  buildEntityDocument,
  SEARCH_DOCUMENT_VERSION,
} from '../database/operations/stitcher/buildEntityDocument';
import { SearchDocuments } from '../stitching/SearchDocuments';
import { DefaultEntitiesCatalog } from './DefaultEntitiesCatalog';
import { fetchMatchingIds } from './query/build/predicates';
import {
  SearchDocumentCounts,
  SearchDocumentThresholds,
} from './query/rules/documentSelectivity';

jest.mock('./query/build/predicates', () => {
  const actual = jest.requireActual('./query/build/predicates');
  return { ...actual, fetchMatchingIds: jest.fn(actual.fetchMatchingIds) };
});

jest.setTimeout(120_000);

const databases = TestDatabases.create();
const postgresIds = databases
  .eachSupportedId()
  .filter(([id]) => id.startsWith('POSTGRES'));

const logger = mockServices.logger.mock();

function uid(n: number) {
  return `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
}

/** A small catalog with the shapes that need care. */
function testEntities(): Entity[] {
  const entities: Entity[] = [];
  let n = 0;
  const owners = ['team-a', 'team-b', 'team-c', 'team-d'];
  const types = ['service', 'website', 'library'];
  for (let i = 0; i < 24; i++) {
    const owner = owners[i % owners.length];
    entities.push({
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        uid: uid(++n),
        name: `component-${String(i).padStart(2, '0')}`,
        namespace: 'default',
        ...(i % 3 === 0 ? { title: `Title ${24 - i}` } : {}),
        ...(i % 4 === 0
          ? { annotations: { 'example.com/readers': owner } }
          : {}),
        ...(i % 5 === 0 ? { tags: ['java', 'grpc'] } : { tags: ['go'] }),
        description: i % 6 === 0 ? (null as any) : `Component ${i}`,
      },
      spec: { type: types[i % types.length], owner, lifecycle: 'production' },
      relations: [
        { type: 'ownedBy', targetRef: `group:default/${owner}` },
        ...(i % 2 === 0
          ? [{ type: 'dependsOn', targetRef: 'resource:default/db' }]
          : []),
      ],
    });
  }
  for (let i = 0; i < 6; i++) {
    entities.push({
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'API',
      metadata: { uid: uid(++n), name: `api-${i}`, namespace: 'default' },
      spec: { type: 'openapi', owner: owners[i % 2] },
      relations: [
        { type: 'ownedBy', targetRef: `group:default/${owners[i % 2]}` },
      ],
    });
  }
  for (const owner of owners) {
    entities.push({
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Group',
      metadata: { uid: uid(++n), name: owner, namespace: 'default' },
      spec: { children: [] },
    });
  }
  // A custom kind with several values for `spec.type`
  entities.push({
    apiVersion: 'example.com/v1',
    kind: 'Custom',
    metadata: { uid: uid(++n), name: 'custom-multi', namespace: 'default' },
    spec: { type: ['a', 'b'], 'odd\ufffd': 'x\ufffd' },
  });
  // A `spec.type` too long to index
  entities.push({
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { uid: uid(++n), name: 'component-long-type' },
    spec: { type: 'x'.repeat(201), owner: 'team-a' },
  });
  // Another namespace
  entities.push({
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { uid: uid(++n), name: 'component-other', namespace: 'other' },
    spec: { type: 'service', owner: 'team-b' },
    relations: [{ type: 'ownedBy', targetRef: 'group:other/team-b' }],
  });
  return entities;
}

async function insertEntities(knex: Knex, entities: Entity[]) {
  for (const entity of entities) {
    const id = entity.metadata.uid!;
    const ref = stringifyEntityRef(entity);
    const json = JSON.stringify(entity);
    await knex('refresh_state').insert({
      entity_id: id,
      entity_ref: ref,
      unprocessed_entity: json,
      errors: '[]',
      next_update_at: '2031-01-01 23:00:00',
      last_discovery_at: '2021-04-01 13:37:00',
    });
    await knex('final_entities').insert({
      entity_id: id,
      entity_ref: ref,
      final_entity: json,
      hash: 'h',
    });
    const rows = buildEntitySearch(id, entity);
    if (rows.length) {
      await knex('search').insert(rows);
    }
  }
}

const name = [{ field: 'metadata.name', order: 'asc' as const }];
const owners = (...teams: string[]) => teams.map(t => `group:default/${t}`);

const filters: Array<FilterPredicate | undefined> = [
  undefined,
  { kind: 'component' },
  { kind: 'Component', 'spec.type': 'SERVICE' },
  { 'spec.type': { $in: ['a', 'b', 'service'] } },
  { $not: { 'spec.type': 'service' } },
  { $not: { 'spec.type': { $in: ['a', 'website'] } } },
  { $all: [{ kind: 'component' }, { $not: { 'spec.type': 'service' } }] },
  { 'spec.type': 'x'.repeat(201) },
  { 'metadata.namespace': 'other' },
  { 'metadata.namespace': { $in: ['default', 'other'] } },
  { 'metadata.annotations.example.com/readers': { $exists: true } },
  { 'metadata.annotations.example.com/readers': { $exists: false } },
  { 'metadata.description': { $exists: true } },
  {
    relations: {
      $contains: { type: 'ownedBy', targetRef: owners('team-a')[0] },
    },
  },
  {
    relations: {
      $contains: {
        type: 'ownedBy',
        targetRef: { $in: owners('team-a', 'team-c') },
      },
    },
  },
  { relations: { $contains: { type: 'dependsOn' } } },
  { 'relations.ownedBy': { $in: owners('team-a', 'team-b', 'team-c') } },
  { $any: [{ kind: 'api' }, { 'relations.ownedBy': owners('team-b')[0] }] },
  {
    $any: Array.from({ length: 17 }, (_, i) => ({
      'metadata.name': `component-${String(i).padStart(2, '0')}`,
    })),
  },
  {
    $not: {
      $any: [
        { 'relations.ownedBy': { $in: owners('team-a', 'team-d') } },
        { 'metadata.annotations.example.com/readers': { $exists: true } },
      ],
    },
  },
  {
    $any: [
      { 'relations.ownedBy': { $in: owners('team-a') } },
      {
        $not: { 'metadata.annotations.example.com/readers': { $exists: true } },
      },
    ],
  },
  { 'metadata.name': { $hasPrefix: 'comp' } },
  { 'metadata.tags': { $contains: 'java' } },
  { kind: { $in: [] } },
  { $any: [] },
  { kind: 'no-such-kind' },
  // edge cases: the marker of the fixed columns as a value, the document's
  // list of keys as a field, an inherited property name, and the absence of
  // a key that no entity has
  { 'spec.type': NO_VALUE },
  { 'spec.type': { $in: [NO_VALUE, 'service'] } },
  { $not: { kind: NO_VALUE } },
  { '?keys': 'kind' },
  { '?keys': { $exists: false } },
  { '?keys': { $exists: true } },
  JSON.parse('{"constructor":"x"}'),
  { 'metadata.annotations.no-such-key': { $exists: false } },
];

const orders = [
  undefined,
  name,
  [{ field: 'metadata.name', order: 'desc' as const }],
  [{ field: 'spec.type', order: 'asc' as const }],
  [{ field: 'metadata.title', order: 'asc' as const }],
];

const thresholdVariants: Array<Partial<SearchDocumentThresholds>> = [
  {},
  { selectiveMax: 0 },
  { longList: 1 },
  { smallResultMax: 0 },
  { selectiveMax: 0, longList: 1, smallResultMax: 0 },
];

async function walk(catalog: DefaultEntitiesCatalog, request: any) {
  const ids: string[] = [];
  let response = await catalog.queryEntities({
    credentials: mockCredentials.none(),
    limit: 7,
    ...request,
  });
  const totalItems = response.totalItems;
  for (;;) {
    ids.push(
      ...response.items.entities.map(
        e => (typeof e === 'string' ? JSON.parse(e) : e)!.metadata.uid,
      ),
    );
    if (!response.pageInfo.nextCursor) {
      break;
    }
    response = await catalog.queryEntities({
      credentials: mockCredentials.none(),
      limit: 7,
      cursor: response.pageInfo.nextCursor,
    });
  }
  return { ids, totalItems };
}

describe.each(postgresIds)('search documents, %p', databaseId => {
  let knex: Knex;

  beforeAll(async () => {
    knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
    await insertEntities(knex, testEntities());
  });

  async function activeDocuments() {
    const documents = new SearchDocuments({ knex, logger, enabled: true });
    await documents.backfill();
    await expect(documents.checkReadiness()).resolves.toBe(true);
    return documents;
  }

  it('backfills documents for entities without a current one', async () => {
    const documents = new SearchDocuments({ knex, logger, enabled: true });
    await expect(documents.checkReadiness()).resolves.toBe(false);

    // A current row must be left alone; an outdated one, or one built from
    // another hash, rewritten
    const [current, outdated, stale] = [uid(1), uid(2), uid(3)];
    const marker = { marker: ['kept'] };
    await knex('search_documents').insert([
      {
        entity_id: current,
        doc: JSON.stringify(marker),
        doc_version: SEARCH_DOCUMENT_VERSION,
        hash: 'h',
      },
      {
        entity_id: outdated,
        doc: JSON.stringify(marker),
        doc_version: SEARCH_DOCUMENT_VERSION - 1,
        hash: 'h',
      },
      {
        entity_id: stale,
        doc: JSON.stringify(marker),
        doc_version: SEARCH_DOCUMENT_VERSION,
        hash: 'older',
      },
    ]);

    const written = await documents.backfill();
    expect(written).toBe(testEntities().length - 1);

    const rows = await knex('search_documents').select();
    expect(rows).toHaveLength(testEntities().length);
    for (const row of rows) {
      const searchRows = await knex('search').where('entity_id', row.entity_id);
      const expected =
        row.entity_id === current
          ? { ...row, doc: marker }
          : buildEntityDocument(row.entity_id, 'h', searchRows);
      expect(row).toEqual(expected);
    }

    // Make the kept row current for the rest of the tests
    await knex('search_documents').where('entity_id', current).delete();
    await documents.backfill();
    await expect(
      new SearchDocuments({ knex, logger, enabled: true }).checkReadiness(),
    ).resolves.toBe(true);
    await expect(
      new SearchDocuments({ knex, logger, enabled: false }).checkReadiness(),
    ).resolves.toBe(false);

    // A stale row must be rewritten before activation
    await knex('search_documents')
      .where('entity_id', stale)
      .update({ hash: 'older', doc: JSON.stringify(marker) });
    await expect(
      new SearchDocuments({ knex, logger, enabled: true }).checkReadiness(),
    ).resolves.toBe(false);
    await expect(documents.backfill()).resolves.toBe(1);
    const [rewritten] = await knex('search_documents').where(
      'entity_id',
      stale,
    );
    expect(rewritten.hash).toBe('h');
    expect(rewritten.doc).not.toEqual(marker);
  });

  it('matches malformed UTF-16 keys and values like PostgreSQL text', async () => {
    const searchDocuments = await activeDocuments();
    const catalog = new DefaultEntitiesCatalog({
      database: knex,
      logger,
      searchDocuments,
    });
    for (const value of ['x\ud800', { $in: ['x\udc00'] }, { $exists: true }]) {
      await expect(
        walk(catalog, { filter: { 'spec.odd\ud800': value } }),
      ).resolves.toEqual({ ids: [uid(35)], totalItems: 1 });
    }
  });

  it('matches literal names and skips selectivity probes for set facets', async () => {
    const searchDocuments = await activeDocuments();
    const counts = new SearchDocumentCounts();
    const catalog = new DefaultEntitiesCatalog({
      database: knex,
      logger,
      searchDocuments,
      searchDocumentCounts: counts,
    });
    await expect(
      walk(catalog, {
        orderFields: name,
        fullTextFilter: { term: 'COMPONENT_' },
      }),
    ).resolves.toEqual({ ids: [], totalItems: 0 });
    const prime = jest.spyOn(counts, 'prime');
    const result = await catalog.facets({
      credentials: mockCredentials.none(),
      facets: ['kind'],
      filter: { $any: [{ 'spec.lifecycle': 'production' }, { kind: 'api' }] },
    });
    expect(result.facets.kind).toHaveLength(2);
    expect(prime).not.toHaveBeenCalled();
  });

  it.each(thresholdVariants.map(t => [JSON.stringify(t), t]))(
    'never matches the values of an earlier publication, thresholds %s',
    async (_label, thresholds) => {
      const searchDocuments = await activeDocuments();
      const documents = new DefaultEntitiesCatalog({
        database: knex,
        logger,
        searchDocuments,
        searchDocumentCounts: new SearchDocumentCounts(thresholds),
      });
      const target = uid(1);
      const [{ value: formerKind, original_value: formerOriginal }] =
        await knex('search')
          .where({ entity_id: target, key: 'kind' })
          .select('value', 'original_value');
      const [{ hash: formerHash }] = await knex('final_entities')
        .where('entity_id', target)
        .select('hash');
      const ids = async (filter: FilterPredicate) =>
        (await walk(documents, { filter })).ids;
      expect(await ids({ kind: formerKind })).toContain(target);

      // Published by a writer that does not write documents, such as an
      // older version of the catalog: new values, no new document
      await knex.transaction(async tx => {
        await tx('final_entities')
          .where('entity_id', target)
          .update({ hash: 'newer' });
        await tx('search')
          .where({ entity_id: target, key: 'kind' })
          .update({ value: 'moved', original_value: 'Moved' });
      });
      try {
        for (const orderFields of orders) {
          const former = await walk(documents, {
            filter: { kind: formerKind },
            orderFields,
          });
          expect(former.ids).not.toContain(target);
          // Left out until it has a document again
          await expect(
            walk(documents, { filter: { kind: 'moved' }, orderFields }),
          ).resolves.toEqual({ ids: [], totalItems: 0 });
        }
        // Equivalent set and document predicates must see the same entities
        // even while the document is missing.
        const membershipFilters: FilterPredicate[] = [
          { kind: { $in: ['component', 'moved'] } },
          { $any: [{ kind: 'component' }, { kind: 'moved' }] },
          { $not: { kind: 'api' } },
          { 'spec.missing': { $exists: false } },
        ];
        for (const filter of membershipFilters) {
          const result = await documents.facets({
            filter,
            facets: ['kind'],
            credentials: mockCredentials.none(),
          });
          expect(result.facets.kind.map(f => f.value)).not.toContain('Moved');
        }
        for (const filter of [undefined, ...membershipFilters]) {
          for (const orderFields of orders) {
            const page = await walk(documents, {
              ...(filter ? { filter } : {}),
              orderFields,
            });
            // Unique IDs: an entity with several values of the sort field is
            // listed once per value, by either engine
            expect([filter, orderFields, page.totalItems]).toEqual([
              filter,
              orderFields,
              new Set(page.ids).size,
            ]);
          }
        }
        await expect(
          documents.facets({
            filter: { kind: formerKind },
            facets: ['metadata.uid'],
            credentials: mockCredentials.none(),
          }),
        ).resolves.not.toMatchObject({
          facets: {
            'metadata.uid': expect.arrayContaining([
              expect.objectContaining({ value: target }),
            ]),
          },
        });

        await searchDocuments.backfill();
        expect(await ids({ kind: 'moved' })).toEqual([target]);
        expect(await ids({ kind: formerKind })).not.toContain(target);
      } finally {
        await knex.transaction(async tx => {
          await tx('final_entities')
            .where('entity_id', target)
            .update({ hash: formerHash });
          await tx('search')
            .where({ entity_id: target, key: 'kind' })
            .update({ value: formerKind, original_value: formerOriginal });
        });
        await searchDocuments.backfill();
      }
    },
  );

  it('fetches payloads after paging a long owner list with permissions', async () => {
    const refs = owners(
      'team-a',
      'team-b',
      ...Array.from({ length: 49 }, (_, i) => `g${i}`),
    );
    const filter: FilterPredicate = {
      $all: [
        { 'relations.ownedBy': { $in: refs } },
        {
          $any: [
            { 'relations.ownedBy': 'group:default/team-b' },
            { $not: { kind: 'component' } },
          ],
        },
      ],
    };
    const searchDocuments = await activeDocuments();
    const legacy = new DefaultEntitiesCatalog({ database: knex, logger });
    const documents = new DefaultEntitiesCatalog({
      database: knex,
      logger,
      searchDocuments,
      searchDocumentCounts: new SearchDocumentCounts({ smallResultMax: 0 }),
    });
    const page = async (request: QueryEntitiesRequest) => {
      const expected = await legacy.queryEntities(request);
      const sqls: string[] = [];
      const onQuery = (q: { sql: string }) => sqls.push(q.sql);
      knex.on('query', onQuery);
      try {
        await expect(documents.queryEntities(request)).resolves.toEqual(
          expected,
        );
      } finally {
        knex.removeListener('query', onQuery);
      }
      expect(sqls).toContainEqual(
        expect.stringMatching(
          /limit \$\d+(?: offset \$\d+)?\) as "page" inner join "final_entities"/i,
        ),
      );
      return expected.pageInfo;
    };

    const base = { credentials: mockCredentials.none(), limit: 3 };
    for (const order of ['asc', 'desc'] as const) {
      const request = {
        ...base,
        filter,
        orderFields: [{ field: 'metadata.name', order }],
      };
      const first = await page(request);
      expect(first.nextCursor).toBeDefined();
      const second = await page({ ...base, cursor: first.nextCursor! });
      expect(second.prevCursor).toBeDefined();
      await page({ ...base, cursor: second.prevCursor! });
      await page({ ...request, offset: 2, totalItems: 'exclude' });
    }
  });

  it('rejects malformed predicates before probing document selectivity', async () => {
    const counts = new SearchDocumentCounts();
    const prime = jest.spyOn(counts, 'prime');
    const catalog = new DefaultEntitiesCatalog({
      database: knex,
      logger,
      searchDocuments: await activeDocuments(),
      searchDocumentCounts: counts,
    });
    const reference = new DefaultEntitiesCatalog({ database: knex, logger });
    for (const filter of [
      { $all: 'foo' },
      { $all: [{ 'spec.owner': 'team-a' }, { $any: 'foo' }] },
    ]) {
      const error = await walk(reference, { filter }).catch(e => e);
      expect(error.name).toBe('InputError');
      await expect(walk(catalog, { filter })).rejects.toMatchObject({
        name: error.name,
        message: error.message,
      });
    }
    expect(prime).not.toHaveBeenCalled();
  });

  it('preserves wide unions when nested under negation', async () => {
    const catalog = new DefaultEntitiesCatalog({
      database: knex,
      logger,
      searchDocuments: await activeDocuments(),
    });
    const branches = Array.from({ length: 17 }, (_, i) => ({
      'metadata.name': `component-${String(i).padStart(2, '0')}`,
    }));
    const filter = { $not: { $any: [...branches, { $all: [] }] } };
    await expect(walk(catalog, { filter })).resolves.toEqual({
      ids: [],
      totalItems: 0,
    });
  });

  it('reads prefetched IDs, payloads and counts from one snapshot', async () => {
    const searchDocuments = await activeDocuments();
    const catalog = new DefaultEntitiesCatalog({
      database: knex,
      logger,
      searchDocuments,
    });
    const filter = { 'metadata.name': 'custom-multi' };
    const target = { entity_id: uid(35) };
    const original = await knex('final_entities')
      .where(target)
      .first('final_entity');
    const prefetch = jest.mocked(fetchMatchingIds);
    const fetchIds = prefetch.getMockImplementation()!;
    prefetch.mockImplementationOnce(async (...args) => {
      const ids = await fetchIds(...args);
      const { rows } = await args[0].raw('show transaction_read_only');
      expect(rows[0].transaction_read_only).toBe('on');
      // Commit an unpublish on another connection before list and count run.
      await knex.transaction(async tx => {
        await tx('search_documents').where(target).delete();
        await tx('final_entities').where(target).update({ final_entity: null });
      });
      return ids;
    });
    try {
      await expect(walk(catalog, { filter })).resolves.toEqual({
        ids: [uid(35)],
        totalItems: 1,
      });
      await expect(walk(catalog, { filter })).resolves.toEqual({
        ids: [],
        totalItems: 0,
      });
    } finally {
      await knex('final_entities').where(target).update(original);
      await searchDocuments.backfill();
    }
  });

  it('avoids prefetch inside a transaction and skips transactions for ordinary reads', async () => {
    const searchDocuments = await activeDocuments();
    const sqls: string[] = [];
    const onQuery = (q: { sql: string }) => sqls.push(q.sql);
    knex.on('query', onQuery);
    try {
      const catalog = new DefaultEntitiesCatalog({
        database: knex,
        logger,
        searchDocuments,
      });
      await walk(catalog, {});
      expect(sqls.some(sql => /^begin/i.test(sql))).toBe(false);
      jest.mocked(fetchMatchingIds).mockClear();
      await knex.transaction(async tx => {
        const nested = new DefaultEntitiesCatalog({
          database: tx,
          logger,
          searchDocuments,
        });
        await expect(
          walk(nested, { filter: { 'metadata.name': 'custom-multi' } }),
        ).resolves.toEqual({ ids: [uid(35)], totalItems: 1 });
      });
      expect(fetchMatchingIds).not.toHaveBeenCalled();
      expect(sqls.some(sql => /^savepoint/i.test(sql))).toBe(false);
    } finally {
      knex.removeListener('query', onQuery);
    }
  });

  it('plans again when the first phase finds more than expected', async () => {
    const reference = new DefaultEntitiesCatalog({ database: knex, logger });
    // Stale counts that call every condition small
    const counts = new SearchDocumentCounts({
      selectiveMax: 50_000,
      smallResultMax: 2,
      longList: 50,
    });
    jest.spyOn(counts, 'count').mockReturnValue(1);
    const documents = new DefaultEntitiesCatalog({
      database: knex,
      logger,
      searchDocuments: await activeDocuments(),
      searchDocumentCounts: counts,
    });
    const sqls: string[] = [];
    const onQuery = (q: { sql: string }) => sqls.push(q.sql);
    knex.on('query', onQuery);
    try {
      const idArray = /"entity_id" = any\(\$\d+::text\[\]\)/;
      // Positive control: a small result really does send an ID array.
      await walk(documents, { filter: { 'metadata.name': 'custom-multi' } });
      expect(sqls.some(sql => idArray.test(sql))).toBe(true);
      sqls.length = 0;
      for (const orderFields of orders) {
        const request = {
          filter: { 'spec.lifecycle': 'production' },
          orderFields,
        };
        const expected = await walk(reference, request);
        expect(expected.ids.length).toBeGreaterThan(2);
        await expect(walk(documents, request)).resolves.toEqual(expected);
      }
      expect(sqls.some(sql => idArray.test(sql))).toBe(false);
    } finally {
      knex.removeListener('query', onQuery);
    }
  });

  it.each(thresholdVariants.map(t => [JSON.stringify(t), t]))(
    'answers every query like the search table, thresholds %s',
    async (_label, thresholds) => {
      const reference = new DefaultEntitiesCatalog({ database: knex, logger });
      const documents = new DefaultEntitiesCatalog({
        database: knex,
        logger,
        searchDocuments: await activeDocuments(),
        searchDocumentCounts: new SearchDocumentCounts(thresholds),
      });

      // The document engine is really used
      const sqls: string[] = [];
      const onQuery = (q: { sql: string }) => sqls.push(q.sql);
      knex.on('query', onQuery);
      await walk(documents, {
        filter: { kind: 'component' },
        orderFields: name,
      });
      knex.removeListener('query', onQuery);
      expect(sqls.some(sql => sql.includes('search_documents'))).toBe(true);

      for (const filter of filters) {
        for (const orderFields of orders) {
          const request = { ...(filter ? { filter } : {}), orderFields };
          const label = JSON.stringify(request);
          await expect(walk(documents, request)).resolves.toEqual(
            await walk(reference, request),
          );
          void label;
        }
        const facetRequest = {
          ...(filter ? { filter } : {}),
          facets: ['kind', 'spec.type'],
          credentials: mockCredentials.none(),
        };
        await expect(documents.facets(facetRequest)).resolves.toEqual(
          await reference.facets(facetRequest),
        );
        const entitiesRequest = {
          ...(filter ? { filter } : {}),
          order: [{ field: 'metadata.name', order: 'asc' as const }],
          credentials: mockCredentials.none(),
        };
        await expect(documents.entities(entitiesRequest)).resolves.toEqual(
          await reference.entities(entitiesRequest),
        );
      }

      // Invalid filters fail the same way
      for (const target of [
        { type: 'ownedBy', badKey: 'x' },
        { targetRef: 'group:default/a' },
        {},
        { type: 7 },
        { type: 'ownedBy', TYPE: 'ownedBy' },
        { type: 'ownedBy', targetRef: { $in: [] } },
        { type: 'ownedBy', targetRef: { $in: [1] } },
        { type: 'ownedBy', targetRef: { $in: ['a'], x: 1 } },
      ]) {
        const invalid = {
          relations: { $contains: target },
        } as unknown as FilterPredicate;
        const error = await walk(reference, { filter: invalid }).catch(e => e);
        expect(error.name).toBe('InputError');
        await expect(walk(documents, { filter: invalid })).rejects.toThrow(
          error.message,
        );
      }

      const fullText = {
        orderFields: name,
        fullTextFilter: { term: 'component-1' },
      };
      await expect(walk(documents, fullText)).resolves.toEqual(
        await walk(reference, fullText),
      );
    },
  );
});
