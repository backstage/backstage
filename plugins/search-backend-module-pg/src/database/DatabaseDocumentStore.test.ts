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
import { IndexableDocument } from '@backstage/plugin-search-common';
import { PgSearchHighlightOptions } from '../PgSearchEngine';
import { DatabaseDocumentStore } from './DatabaseDocumentStore';
import { randomUUID as uuidv4 } from 'node:crypto';

const highlightOptions: PgSearchHighlightOptions = {
  preTag: '<tag>',
  postTag: '</tag>',
  useHighlight: false,
  maxWords: 35,
  minWords: 15,
  shortWord: 3,
  highlightAll: false,
  maxFragments: 0,
  fragmentDelimiter: ' ... ',
};

jest.setTimeout(60_000);

const unsupportedDatabases = TestDatabases.create({
  ids: ['MYSQL_8', 'POSTGRES_9', 'SQLITE_3'],
});

describe.each(unsupportedDatabases.eachSupportedId())(
  'DatabaseDocumentStore unsupported, %p',
  databaseId => {
    it('should return support state', async () => {
      const knex = await unsupportedDatabases.init(databaseId);
      const supported = await DatabaseDocumentStore.supported(knex);

      expect(supported).toBe(false);
    });

    it('should fail to create', async () => {
      const knex = await unsupportedDatabases.init(databaseId);
      const databaseManager = mockServices.database({ knex });
      await expect(
        async () => await DatabaseDocumentStore.create(databaseManager),
      ).rejects.toThrow();
    });
  },
);

const supportedDatabases = TestDatabases.create({
  ids: ['POSTGRES_14'],
});

describe.each(supportedDatabases.eachSupportedId())(
  'DatabaseDocumentStore supported, %p',
  databaseId => {
    async function createStore() {
      const knex = await supportedDatabases.init(databaseId);
      const databaseManager = mockServices.database({ knex });
      const store = await DatabaseDocumentStore.create(databaseManager);

      return { store, knex };
    }

    it('should return support state', async () => {
      const knex = await supportedDatabases.init(databaseId);
      const supported = await DatabaseDocumentStore.supported(knex);

      expect(supported).toBe(true);
    });

    it('should insert documents', async () => {
      const { store, knex } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'TITLE 1',
            text: 'TEXT 1',
            location: 'LOCATION-1',
          },
          {
            title: 'TITLE 2',
            text: 'TEXT 2',
            location: 'LOCATION-2',
          },
        ]);
        await store.completeInsert(tx, 'my-type');
      });

      expect(
        await knex.count('*').where('type', 'my-type').from('documents'),
      ).toEqual([{ count: '2' }]);
    });

    it('should re-index unchanged documents without re-inserting or failing', async () => {
      const { store, knex } = await createStore();

      const documents = [
        {
          title: 'TITLE 1',
          text: 'TEXT 1',
          location: 'LOCATION-1',
        },
        {
          title: 'TITLE 2',
          text: 'TEXT 2',
          location: 'LOCATION-2',
        },
      ];

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', documents);
        await store.completeInsert(tx, 'my-type');
      });

      expect(
        await knex.count('*').where('type', 'my-type').from('documents'),
      ).toEqual([{ count: '2' }]);

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', documents);
        await tx.raw(`
          CREATE FUNCTION pg_temp.reject_document_insert() RETURNS trigger
          LANGUAGE plpgsql AS $$
          BEGIN
            RAISE EXCEPTION 'Unchanged documents must be filtered before insertion';
          END;
          $$;
          CREATE TRIGGER reject_document_insert
          BEFORE INSERT ON documents
          FOR EACH ROW EXECUTE FUNCTION pg_temp.reject_document_insert();
        `);
        await store.completeInsert(tx, 'my-type');
        await tx.raw(`
          DROP TRIGGER reject_document_insert ON documents;
          DROP FUNCTION pg_temp.reject_document_insert();
        `);
      });

      expect(
        await knex.count('*').where('type', 'my-type').from('documents'),
      ).toEqual([{ count: '2' }]);
    });

    it('should insert truncated documents', async () => {
      const { store, knex } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);

        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'TITLE 1',
            text: Array.from({ length: 100000 })
              .map(() => uuidv4()) // text tokens should be unique to overflow the tsvector indexing and trigger truncation
              .join(' '),
            location: 'LOCATION-1',
          },
        ]);
        await store.completeInsert(tx, 'my-type', true);
      });

      expect(
        await knex.count('*').where('type', 'my-type').from('documents'),
      ).toEqual([{ count: '1' }]);
    });

    it('should insert documents in batches', async () => {
      const { store, knex } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'TITLE 1',
            text: 'TEXT 1',
            location: 'LOCATION-1',
          },
          {
            title: 'TITLE 2',
            text: 'TEXT 2',
            location: 'LOCATION-2',
          },
        ]);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'TITLE 3',
            text: 'TEXT 3',
            location: 'LOCATION-3',
          },
          {
            title: 'TITLE 4',
            text: 'TEXT 4',
            location: 'LOCATION-4',
          },
        ]);
        await store.completeInsert(tx, 'my-type');
      });

      expect(
        await knex.count('*').where('type', 'my-type').from('documents'),
      ).toEqual([{ count: '4' }]);
    });

    it('should clear index for type', async () => {
      const { store, knex } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'test', [
          {
            title: 'TITLE 1',
            text: 'TEXT 1',
            location: 'LOCATION-1',
          },
        ]);
        await store.completeInsert(tx, 'test');
      });
      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'TITLE 1',
            text: 'TEXT 1',
            location: 'LOCATION-1',
          },
          {
            title: 'TITLE 2',
            text: 'TEXT 2',
            location: 'LOCATION-2',
          },
        ]);
        await store.completeInsert(tx, 'my-type');
      });
      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.completeInsert(tx, 'my-type');
      });

      expect(
        await knex.count('*').where('type', 'test').from('documents'),
      ).toEqual([{ count: '1' }]);
      expect(
        await knex.count('*').where('type', 'my-type').from('documents'),
      ).toEqual([{ count: '0' }]);
    });

    it('should return requested range', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'test', [
          {
            title: 'Lorem Ipsum',
            text: 'Hello World',
            location: 'LOCATION-1',
          },
          {
            title: 'Hello World',
            text: 'Around the world',
            location: 'LOCATION-1',
          },
          {
            title: 'Another one',
            text: 'From the next page',
            location: 'LOCATION-1',
          },
        ]);
        await store.completeInsert(tx, 'test');
      });

      const allRows = await store.transaction(tx =>
        store.query(tx, {
          pgTerm: 'Hello & World',
          offset: 0,
          limit: 25,
          normalization: 0,
          options: highlightOptions,
        }),
      );

      const rows = await store.transaction(tx =>
        store.query(tx, {
          pgTerm: 'Hello & World',
          offset: 1,
          limit: 1,
          normalization: 0,
          options: highlightOptions,
        }),
      );

      expect(allRows).toHaveLength(2);
      expect(rows).toEqual([allRows[1]]);
    });

    it('should return deterministic non-overlapping pages when ranks tie', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'test', [
          {
            title: 'Shared term doc 1',
            text: 'Same ranking text',
            location: 'LOCATION-1',
          },
          {
            title: 'Shared term doc 2',
            text: 'Same ranking text',
            location: 'LOCATION-2',
          },
          {
            title: 'Shared term doc 3',
            text: 'Same ranking text',
            location: 'LOCATION-3',
          },
        ]);
        await store.completeInsert(tx, 'test');
      });

      const queryCases = [
        { pgTerm: 'Same & ranking', options: highlightOptions },
        {
          pgTerm: 'Same & ranking',
          options: { ...highlightOptions, useHighlight: true },
        },
        { pgTerm: undefined, options: highlightOptions },
      ];

      for (const queryCase of queryCases) {
        const allRows = await store.transaction(tx =>
          store.query(tx, {
            ...queryCase,
            offset: 0,
            limit: 10,
            normalization: 0,
          }),
        );
        expect(allRows).toHaveLength(3);

        const pagedTitles: string[] = [];
        for (let offset = 0; offset < 3; offset++) {
          const page = await store.transaction(tx =>
            store.query(tx, {
              ...queryCase,
              offset,
              limit: 1,
              normalization: 0,
            }),
          );
          expect(page).toHaveLength(1);
          pagedTitles.push(page[0].document.title);
        }

        expect(pagedTitles).toEqual(allRows.map(row => row.document.title));
        expect(new Set(pagedTitles).size).toBe(3);
      }
    });

    it('query by term', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'test', [
          {
            title: 'Lorem Ipsum',
            text: 'Hello World',
            location: 'LOCATION-1',
          },
          {
            title: 'Hello World',
            text: 'Around the world',
            location: 'LOCATION-1',
          },
        ]);
        await store.completeInsert(tx, 'test');
      });

      const rows = await store.transaction(tx =>
        store.query(tx, {
          pgTerm: 'Hello & World',
          offset: 0,
          limit: 25,
          normalization: 0,
          options: highlightOptions,
        }),
      );

      expect(rows).toHaveLength(2);
      expect(rows).toEqual(
        expect.arrayContaining([
          {
            total_count: '2',
            document: {
              location: 'LOCATION-1',
              text: 'Around the world',
              title: 'Hello World',
            },
            rank: expect.any(Number),
            type: 'test',
          },
          {
            total_count: '2',
            document: {
              location: 'LOCATION-1',
              text: 'Hello World',
              title: 'Lorem Ipsum',
            },
            rank: expect.any(Number),
            type: 'test',
          },
        ]),
      );
    });

    it('supports punctuation in highlight options', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'test', [
          {
            title: 'Hello World',
            text: 'Around the world',
            location: 'LOCATION-1',
          },
        ]);
        await store.completeInsert(tx, 'test');
      });

      const rows = await store.transaction(tx =>
        store.query(tx, {
          pgTerm: 'Hello',
          offset: 0,
          limit: 25,
          normalization: 0,
          options: {
            ...highlightOptions,
            useHighlight: true,
            fragmentDelimiter: `that's "all", folks`,
          },
        }),
      );

      expect(rows).toHaveLength(1);
      expect(rows[0].highlight).toEqual(
        expect.objectContaining({ title: '<tag>Hello</tag> World' }),
      );
    });

    it('query by term for specific type', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'Lorem Ipsum',
            text: 'Hello World',
            location: 'LOCATION-1',
          },
        ]);
        await store.completeInsert(tx, 'my-type');
      });
      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'test', [
          {
            title: 'Hello World',
            text: 'Around the world',
            location: 'LOCATION-1',
          },
        ]);
        await store.completeInsert(tx, 'test');
      });

      const rows = await store.transaction(tx =>
        store.query(tx, {
          pgTerm: 'Hello & World',
          types: ['my-type'],
          offset: 0,
          limit: 25,
          normalization: 0,
          options: highlightOptions,
        }),
      );

      expect(rows).toEqual([
        {
          total_count: '1',
          document: {
            location: 'LOCATION-1',
            text: 'Hello World',
            title: 'Lorem Ipsum',
          },
          rank: expect.any(Number),
          type: 'my-type',
        },
      ]);
    });

    it('query by term and filter by field', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'Lorem Ipsum',
            text: 'Hello World',
            myField: 'this',
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
          {
            title: 'Dolor sit amet',
            text: 'Hello World',
            myField: 'that',
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
          {
            title: 'Hello World',
            text: 'Around the world',
            location: 'LOCATION-1',
          },
        ]);
        await store.completeInsert(tx, 'my-type');
      });

      const rows = await store.transaction(tx =>
        store.query(tx, {
          pgTerm: 'Hello & World',
          fields: { myField: 'this' },
          offset: 0,
          limit: 25,
          normalization: 0,
          options: highlightOptions,
        }),
      );

      expect(rows).toEqual([
        {
          total_count: '1',
          document: {
            location: 'LOCATION-1',
            text: 'Hello World',
            title: 'Lorem Ipsum',
            myField: 'this',
          },
          rank: expect.any(Number),
          type: 'my-type',
        },
      ]);
    });

    it('query by term and filter by field (any of)', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'Lorem Ipsum',
            text: 'Hello World',
            myField: 'this',
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
          {
            title: 'Dolor sit amet',
            text: 'Hello World',
            myField: 'that',
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
          {
            title: 'Hello World',
            text: 'Around the world',
            location: 'LOCATION-1',
          },
          {
            title: 'Sed ut perspiciatis',
            text: 'Hello World',
            myField: ['that', 'not'],
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
          {
            title: 'Consectetur adipiscing',
            text: 'Hello World',
            myField: ['that', 'not', 'where'],
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
        ]);
        await store.completeInsert(tx, 'my-type');
      });

      const rows = await store.transaction(tx =>
        store.query(tx, {
          pgTerm: 'Hello & World',
          fields: { myField: ['this', 'that'] },
          offset: 0,
          limit: 25,
          normalization: 0,
          options: highlightOptions,
        }),
      );

      expect(rows).toHaveLength(4);
      expect(rows).toEqual(
        expect.arrayContaining([
          {
            total_count: '4',
            document: {
              location: 'LOCATION-1',
              text: 'Hello World',
              title: 'Lorem Ipsum',
              myField: 'this',
            },
            rank: expect.any(Number),
            type: 'my-type',
          },
          {
            total_count: '4',
            document: {
              location: 'LOCATION-1',
              text: 'Hello World',
              title: 'Dolor sit amet',
              myField: 'that',
            },
            rank: expect.any(Number),
            type: 'my-type',
          },
          {
            total_count: '4',
            document: {
              location: 'LOCATION-1',
              text: 'Hello World',
              title: 'Sed ut perspiciatis',
              myField: ['that', 'not'],
            },
            rank: expect.any(Number),
            type: 'my-type',
          },
          {
            total_count: '4',
            document: {
              location: 'LOCATION-1',
              text: 'Hello World',
              title: 'Consectetur adipiscing',
              myField: ['that', 'not', 'where'],
            },
            rank: expect.any(Number),
            type: 'my-type',
          },
        ]),
      );
    });

    it('query by term and filter by fields', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'Lorem Ipsum',
            text: 'Hello World',
            myField: 'this',
            otherField: 'another',
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
          {
            title: 'Dolor sit amet',
            text: 'Hello World',
            myField: 'this',
            otherField: 'unknown',
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
        ]);
        await store.completeInsert(tx, 'my-type');
      });

      const rows = await store.transaction(tx =>
        store.query(tx, {
          pgTerm: 'Hello & World',
          fields: { myField: 'this', otherField: 'another' },
          offset: 0,
          limit: 25,
          normalization: 0,
          options: highlightOptions,
        }),
      );

      expect(rows).toEqual([
        {
          total_count: '1',
          document: {
            location: 'LOCATION-1',
            text: 'Hello World',
            title: 'Lorem Ipsum',
            myField: 'this',
            otherField: 'another',
          },
          rank: expect.any(Number),
          type: 'my-type',
        },
      ]);
    });

    it('query without term and filter by field', async () => {
      const { store } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'Lorem Ipsum',
            text: 'Hello World',
            myField: 'this',
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
          {
            title: 'Dolor sit amet',
            text: 'Hello World',
            myField: 'this',
            location: 'LOCATION-1',
          } as unknown as IndexableDocument,
        ]);
        await store.completeInsert(tx, 'my-type');
      });

      const rows = await store.transaction(tx =>
        store.query(tx, {
          fields: { myField: 'this' },
          offset: 0,
          limit: 25,
          normalization: 0,
          options: highlightOptions,
        }),
      );

      expect(rows).toHaveLength(2);
      expect(rows).toEqual(
        expect.arrayContaining([
          {
            total_count: '2',
            document: {
              title: 'Lorem Ipsum',
              text: 'Hello World',
              myField: 'this',
              location: 'LOCATION-1',
            } as unknown as IndexableDocument,
            rank: expect.any(Number),
            type: 'my-type',
          },
          {
            total_count: '2',
            document: {
              title: 'Dolor sit amet',
              text: 'Hello World',
              myField: 'this',
              location: 'LOCATION-1',
            } as unknown as IndexableDocument,
            rank: expect.any(Number),
            type: 'my-type',
          },
        ]),
      );
    });

    it('should remove deleted documents and add new ones', async () => {
      const { store, knex } = await createStore();

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'TITLE 1',
            text: 'TEXT 1',
            location: 'LOCATION-1',
          },
          {
            title: 'TITLE 2',
            text: 'TEXT 2',
            location: 'LOCATION-2',
          },
        ]);
        await store.completeInsert(tx, 'my-type');
      });

      await expect(
        knex.count('*').where('type', 'my-type').from('documents'),
      ).resolves.toEqual([{ count: '2' }]);
      const results_pre = await knex
        .select('*')
        .where('type', 'my-type')
        .from('documents');
      expect(results_pre).toHaveLength(2);
      expect(results_pre[0].document.title).toBe('TITLE 1');
      expect(results_pre[0].document.text).toBe('TEXT 1');
      expect(results_pre[1].document.title).toBe('TITLE 2');

      await store.transaction(async tx => {
        await store.prepareInsert(tx);
        await store.insertDocuments(tx, 'my-type', [
          {
            title: 'TITLE 1',
            text: 'TEXT 1 updated',
            location: 'LOCATION-1',
          },
          {
            title: 'TITLE 3',
            text: 'TEXT 3',
            location: 'LOCATION-3',
          },
        ]);
        await store.completeInsert(tx, 'my-type');
      });

      await expect(
        knex.count('*').where('type', 'my-type').from('documents'),
      ).resolves.toEqual([{ count: '2' }]);
      const results_post = await knex
        .select('*')
        .where('type', 'my-type')
        .from('documents');
      expect(results_post).toHaveLength(2);
      expect(results_post[0].document.title).toBe('TITLE 1');
      expect(results_post[0].document.text).toBe('TEXT 1 updated');
      expect(results_post[1].document.title).toBe('TITLE 3');
    });
  },
);
