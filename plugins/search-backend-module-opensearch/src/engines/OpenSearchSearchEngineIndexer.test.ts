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

import { mockServices } from '@backstage/backend-test-utils';
import type { IndexableDocument } from '@backstage/plugin-search-common';
import { Client } from '@opensearch-project/opensearch';
import { createOpenSearchAuthTransport } from './OpenSearchAuthTransport';
import { OpenSearchSearchEngineIndexer } from './OpenSearchSearchEngineIndexer';

const documents: IndexableDocument[] = [
  { title: 'One', text: 'First document', location: 'url:a' },
  { title: 'Two', text: 'Second document', location: 'url:b' },
];

type BulkStatsOverride = {
  failed?: number;
  successful?: number;
  aborted?: boolean;
  retry?: number;
};

function createWrapper(stats: BulkStatsOverride = {}) {
  // Mirrors the shape of `BulkStats` returned by the OpenSearch bulk helper,
  // which resolves even when individual documents failed.
  const captured: {
    operations: any[];
    bulkBody: string[];
    refreshOnCompletion?: string | boolean;
    onDrop?: (drop: any) => void;
  } = { operations: [], bulkBody: [] };

  const bulk = jest.fn(
    ({ datasource, onDocument, onDrop, refreshOnCompletion }) => {
      captured.refreshOnCompletion = refreshOnCompletion;
      captured.onDrop = onDrop;
      datasource.on('data', (doc: any) => {
        const action = onDocument(doc);
        captured.operations.push(action);
        // The real bulk helper serializes the action verbatim into the NDJSON
        // request body, so capture the same structure here.
        captured.bulkBody.push(JSON.stringify(action), JSON.stringify(doc));
      });
      return new Promise(resolve =>
        datasource.on('end', () =>
          resolve({
            total: captured.operations.length,
            failed: 0,
            successful: captured.operations.length,
            retry: 0,
            noop: 0,
            time: 1,
            bytes: 1,
            aborted: false,
            ...stats,
          }),
        ),
      );
    },
  );

  return {
    bulk,
    captured,
    listIndices: jest.fn().mockResolvedValue({ body: {} }),
    createIndex: jest.fn().mockResolvedValue({ body: {} }),
    deleteIndex: jest.fn().mockResolvedValue({ body: {} }),
    updateAliases: jest.fn().mockResolvedValue({ body: {} }),
  } as any;
}

async function runIndexer(
  indexer: OpenSearchSearchEngineIndexer,
  docs = documents,
) {
  await new Promise<void>((resolve, reject) => {
    indexer.on('error', reject);
    indexer.on('finish', resolve);
    docs.forEach(doc => indexer.write(doc));
    indexer.end();
  });
}

describe('OpenSearchSearchEngineIndexer', () => {
  const logger = mockServices.logger.mock();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('indexes documents into a new index and moves the alias', async () => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: 'prefix-',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
    });

    await runIndexer(indexer);

    expect(wrapper.listIndices).toHaveBeenCalledWith({
      index: 'prefix-docs-index__*',
    });
    expect(wrapper.createIndex).toHaveBeenCalledWith({
      index: expect.stringMatching(/^prefix-docs-index__\d+$/),
    });
    expect(wrapper.updateAliases).toHaveBeenCalledWith({
      actions: [
        { remove: { index: 'prefix-docs-index__*', alias: 'docs__search' } },
        { add: { index: indexer.indexName, alias: 'docs__search' } },
      ],
    });
    expect(wrapper.bulk.mock.calls[0][0].refreshOnCompletion).toBe(
      indexer.indexName,
    );
  });

  it('places document ids inside the bulk index action metadata', async () => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
      batchKeyField: 'location',
    });

    await runIndexer(indexer);

    expect(wrapper.captured.operations).toEqual(
      documents.map(doc => ({
        index: { _index: indexer.indexName, _id: doc.location },
      })),
    );
    // Verify the actual serialized bulk request, not just the callback result.
    expect(JSON.parse(wrapper.captured.bulkBody[0])).toEqual({
      index: { _index: indexer.indexName, _id: documents[0].location },
    });
    expect(wrapper.captured.bulkBody[0]).not.toContain('"_id":null');
  });

  it('only sets _id when the batch key field has a usable value', async () => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
      batchKeyField: 'location',
    });
    const docs = [
      { title: 'zero', text: '', location: 0 },
      { title: 'empty', text: '', location: '' },
      { title: 'missing', text: '' },
    ] as any[];

    await runIndexer(indexer, docs);

    expect(wrapper.captured.operations).toEqual([
      { index: { _index: indexer.indexName, _id: '0' } },
      { index: { _index: indexer.indexName } },
      { index: { _index: indexer.indexName } },
    ]);
  });

  it.each([
    ['a string', 'url:a', 'url:a'],
    ['a number', 42, '42'],
    ['zero', 0, '0'],
    ['a negative number', -7, '-7'],
    ['false', false, 'false'],
    ['true', true, 'true'],
  ])('accepts %s as a bulk document id', async (_name, value, expected) => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
      batchKeyField: 'location',
    });

    await runIndexer(indexer, [
      { title: 'one', text: '', location: value } as any,
    ]);

    expect(wrapper.captured.operations).toEqual([
      { index: { _index: indexer.indexName, _id: expected } },
    ]);
  });

  it.each([
    ['an empty string', ''],
    ['undefined', undefined],
    ['null', null],
  ])('does not set an explicit id for %s', async (_name, value) => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
      batchKeyField: 'location',
    });

    await runIndexer(indexer, [
      { title: 'one', text: '', location: value } as any,
    ]);

    expect(wrapper.captured.operations).toEqual([
      { index: { _index: indexer.indexName } },
    ]);
  });

  it.each([
    ['NaN', NaN],
    ['positive infinity', Infinity],
    ['negative infinity', -Infinity],
    ['an object', { id: 1 }],
    ['an array', ['a']],
  ])('rejects %s as a bulk document id', async (_name, value) => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
      batchKeyField: 'location',
    });

    await expect(
      runIndexer(indexer, [{ title: 'one', text: '', location: value } as any]),
    ).rejects.toThrow(/Invalid document id for batchKeyField 'location'/);
    expect(wrapper.updateAliases).not.toHaveBeenCalled();
  });

  it('skips refresh for OpenSearch Serverless', async () => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
      skipRefresh: true,
    });

    await runIndexer(indexer);

    expect(wrapper.bulk.mock.calls[0][0].refreshOnCompletion).toBe(false);
  });

  it('keeps the currently aliased index and deletes stale indices after a successful run', async () => {
    const wrapper = createWrapper();
    wrapper.listIndices.mockResolvedValue({
      body: {
        'docs-index__100': { aliases: { docs__search: {} } },
        'docs-index__90': { aliases: {} },
      },
    });
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
    });

    await runIndexer(indexer);

    expect(wrapper.deleteIndex).toHaveBeenCalledWith({
      index: ['docs-index__90'],
    });
    expect(wrapper.deleteIndex).not.toHaveBeenCalledWith({
      index: ['docs-index__100'],
    });
  });

  it('deletes the new index without swapping aliases when no documents were indexed', async () => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
    });

    await runIndexer(indexer, []);

    expect(wrapper.deleteIndex).toHaveBeenCalledWith({
      index: indexer.indexName,
    });
    expect(wrapper.updateAliases).not.toHaveBeenCalled();
  });

  it('surfaces bulk promise rejections without swapping aliases', async () => {
    const wrapper = createWrapper();
    wrapper.bulk.mockImplementation(() =>
      Promise.reject(new Error('bulk failed')),
    );
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
    });

    await expect(runIndexer(indexer)).rejects.toThrow(
      'OpenSearch bulk indexing failed (Error)',
    );
    expect(wrapper.updateAliases).not.toHaveBeenCalled();
  });

  it('fails promptly when auth rejects during the real bulk request', async () => {
    // Use a real OpenSearch client (and therefore the real bulk helper)
    // backed by an auth transport whose provider rejects. Before the fix,
    // the helper threw while destructuring `{ body }` from the callback's
    // undefined result and the indexing run hung until the task timeout.
    const failure = new Error('Token fetch failed');
    const client = new Client({
      node: 'http://127.0.0.1:9200',
      Transport: createOpenSearchAuthTransport({
        getAuthHeaders: jest.fn().mockRejectedValue(failure),
      }),
    });
    const wrapper = {
      bulk: jest.fn((options: any) => client.helpers.bulk(options)),
      listIndices: jest.fn().mockResolvedValue({ body: {} }),
      createIndex: jest.fn().mockResolvedValue({ body: {} }),
      deleteIndex: jest.fn().mockResolvedValue({ body: {} }),
      updateAliases: jest.fn().mockResolvedValue({ body: {} }),
    } as any;
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
    });

    await expect(runIndexer(indexer)).rejects.toThrow(
      'OpenSearch bulk indexing failed (Error)',
    );
    expect(wrapper.updateAliases).not.toHaveBeenCalled();

    // Cleanup after the failure must still work. The stream may already
    // have closed as part of the error, so only wait if it has not.
    if (!indexer.closed) {
      const closed = new Promise(resolve => indexer.once('close', resolve));
      indexer.destroy();
      await closed;
    }
  });

  it.each([
    ['a failed document', { failed: 1, successful: 1, total: 2 }],
    [
      'partial failures after retries',
      { failed: 1, successful: 1, total: 2, retry: 2 },
    ],
    [
      'an aborted bulk operation',
      { aborted: true, failed: 0, successful: 1, total: 1 },
    ],
    [
      'no successfully indexed documents',
      { failed: 0, successful: 0, total: 2 },
    ],
  ])('rejects %s before swapping aliases', async (_name, stats) => {
    const wrapper = createWrapper(stats);
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
    });

    await expect(runIndexer(indexer)).rejects.toThrow(/Bulk indexing failed/);
    expect(wrapper.updateAliases).not.toHaveBeenCalled();
  });

  it('rotates the alias when every document is indexed successfully', async () => {
    const wrapper = createWrapper();
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
    });

    await runIndexer(indexer);

    expect(wrapper.updateAliases).toHaveBeenCalledWith({
      actions: [
        { remove: { index: 'docs-index__*', alias: 'docs__search' } },
        { add: { index: indexer.indexName, alias: 'docs__search' } },
      ],
    });
  });

  it('aborts the bulk helper and datasource when destroyed mid-indexing', async () => {
    const abort = jest.fn();
    const wrapper = createWrapper();
    wrapper.bulk.mockReturnValue(
      Object.assign(new Promise(() => {}), { abort }),
    );
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
    });
    const datasource = wrapper.bulk.mock.calls[0][0].datasource;

    // Wait for the stream's deferred construction so that destroy() runs
    // _destroy immediately rather than queueing it.
    await new Promise(resolve => setImmediate(resolve));
    const closed = new Promise(resolve => indexer.once('close', resolve));
    indexer.destroy();
    await closed;

    expect(abort).toHaveBeenCalledTimes(1);
    expect(datasource.destroyed).toBe(true);
  });

  it('rejects a pending backpressure wait when the bulk helper fails', async () => {
    let rejectBulk!: (error: Error) => void;
    const wrapper = createWrapper();
    wrapper.bulk.mockReturnValue(
      Object.assign(
        new Promise((_, reject) => {
          rejectBulk = reject;
        }),
        { abort: jest.fn() },
      ),
    );
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 1,
    });

    await indexer.index([documents[0]]);
    const pending = indexer.index([documents[1]]);
    // Let the backpressure wait start before failing the bulk helper.
    await new Promise(resolve => setTimeout(resolve, 60));
    rejectBulk(new Error('bulk exploded'));

    await expect(pending).rejects.toThrow(
      'OpenSearch bulk indexing failed (Error)',
    );
  });

  it('rejects a pending backpressure wait when destroyed', async () => {
    const abort = jest.fn();
    const wrapper = createWrapper();
    wrapper.bulk.mockReturnValue(
      Object.assign(new Promise(() => {}), { abort }),
    );
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 1,
    });

    await indexer.index([documents[0]]);
    const pending = indexer.index([documents[1]]);
    await new Promise(resolve => setTimeout(resolve, 60));

    indexer.destroy();

    await expect(pending).rejects.toThrow(/destroyed/);
    expect(abort).toHaveBeenCalledTimes(1);
  });

  it('logs dropped document ids and server error details without document content', async () => {
    const wrapper = createWrapper({ failed: 1, successful: 1 });
    const indexer = new OpenSearchSearchEngineIndexer({
      type: 'docs',
      indexPrefix: '',
      indexSeparator: '-index__',
      alias: 'docs__search',
      logger,
      clientWrapper: wrapper,
      batchSize: 100,
      batchKeyField: 'location',
    });

    await indexer.initialize();
    wrapper.captured.onDrop?.({
      status: 400,
      error: {
        type: 'mapper_parsing_exception',
        reason: 'failed to parse field [location]',
        caused_by: { type: 'illegal_argument_exception', reason: 'x' },
      },
      operation: {
        index: { _index: indexer.indexName, _id: 'url:a' },
      },
      document: { title: 'private-title-sentinel', location: 'url:a' },
      retried: false,
    });

    const indexerLogger = logger.child.mock.results[0]?.value as typeof logger;
    expect(indexerLogger.warn).toHaveBeenCalledWith(
      'OpenSearch bulk indexing dropped a document',
      {
        index: indexer.indexName,
        documentId: 'url:a',
        status: 400,
        errorType: 'mapper_parsing_exception',
        errorReason: 'failed to parse field [location]',
      },
    );
    expect(JSON.stringify(indexerLogger.warn.mock.calls)).not.toContain(
      'private-title-sentinel',
    );
  });
});
