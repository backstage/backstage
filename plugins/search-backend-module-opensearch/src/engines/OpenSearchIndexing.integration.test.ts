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
import { ConfigReader } from '@backstage/config';
import type { IndexableDocument } from '@backstage/plugin-search-common';
import type { BulkStats } from '@opensearch-project/opensearch/lib/Helpers.js';
import { OpenSearchSearchEngine } from './OpenSearchSearchEngine';

jest.mock('./OpenSearchClientWrapper', () => {
  const wrapper = {
    search: jest.fn(),
    bulk: jest.fn(),
    listIndices: jest.fn(),
    createIndex: jest.fn(),
    deleteIndex: jest.fn(),
    putIndexTemplate: jest.fn(),
    updateAliases: jest.fn(),
    getAlias: jest.fn(),
    indexExists: jest.fn(),
  };
  return {
    OpenSearchClientWrapper: {
      fromClientOptions: jest.fn(() => wrapper),
    },
    __wrapper: wrapper,
  };
});

const wrapper = (jest.requireMock('./OpenSearchClientWrapper') as any)
  .__wrapper;
const logger = mockServices.logger.mock();

const documents: IndexableDocument[] = [
  { title: 'One', text: 'First document', location: 'url:a' },
  { title: 'Two', text: 'Second document', location: 'url:b' },
];

function stats(overrides: Partial<BulkStats> = {}): BulkStats {
  return {
    total: 2,
    failed: 0,
    retry: 0,
    successful: 2,
    noop: 0,
    time: 1,
    bytes: 1,
    aborted: false,
    ...overrides,
  };
}

function bulkResolvingWith(result: BulkStats) {
  wrapper.bulk.mockImplementation(
    ({
      datasource,
      onDocument,
    }: {
      datasource: any;
      onDocument: (doc: any) => any;
    }) =>
      new Promise(resolve => {
        datasource.on('data', (doc: any) => onDocument(doc));
        datasource.on('end', () => resolve(result));
      }),
  );
}

async function index(engine: OpenSearchSearchEngine) {
  const indexer = await engine.getIndexer('docs');
  await new Promise<void>((resolve, reject) => {
    indexer.on('error', reject);
    indexer.on('finish', resolve);
    documents.forEach(doc => indexer.write(doc));
    indexer.end();
  });
}

async function waitFor(predicate: () => boolean) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (predicate()) {
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  throw new Error('Timed out waiting for index cleanup');
}

function engineLogger() {
  return logger.child.mock.results[0]?.value as typeof logger;
}

describe('OpenSearch indexing alias safety', () => {
  let engine: OpenSearchSearchEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    wrapper.listIndices.mockResolvedValue({
      body: {
        'docs-index__100': { aliases: { docs__search: {} } },
      },
    });
    wrapper.createIndex.mockResolvedValue({ body: {} });
    wrapper.deleteIndex.mockResolvedValue({ body: {} });
    wrapper.updateAliases.mockResolvedValue({ body: {} });
    wrapper.getAlias.mockResolvedValue({
      body: { 'docs-index__100': { aliases: { docs__search: {} } } },
    });
    bulkResolvingWith(stats());
    engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
  });

  it('rotates the alias to the complete index on a successful bulk run', async () => {
    await index(engine);

    expect(wrapper.updateAliases).toHaveBeenCalledWith({
      actions: [
        { remove: { index: 'docs-index__*', alias: 'docs__search' } },
        {
          add: {
            index: expect.stringMatching(/^docs-index__\d+$/),
            alias: 'docs__search',
          },
        },
      ],
    });
    expect(wrapper.deleteIndex).not.toHaveBeenCalledWith({
      index: 'docs-index__100',
    });
  });

  it.each([
    [
      'the bulk promise rejects',
      () => Promise.reject(new Error('bulk failed')),
    ],
    [
      'the bulk result reports failed documents',
      () => Promise.resolve(stats({ failed: 1, successful: 1 })),
    ],
    [
      'the bulk result is aborted',
      () => Promise.resolve(stats({ aborted: true, successful: 0 })),
    ],
    [
      'the bulk result reports partial failures after retries',
      () => Promise.resolve(stats({ failed: 1, successful: 1, retry: 2 })),
    ],
  ])(
    'keeps the existing alias and cleans up when %s',
    async (_name, bulkImpl) => {
      wrapper.bulk.mockImplementation(bulkImpl);

      await expect(index(engine)).rejects.toThrow();

      expect(wrapper.updateAliases).not.toHaveBeenCalled();
      await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
      expect(wrapper.deleteIndex).toHaveBeenCalledWith({
        index: expect.stringMatching(/^docs-index__\d+$/),
      });
      expect(wrapper.deleteIndex).not.toHaveBeenCalledWith({
        index: 'docs-index__100',
      });
    },
  );

  it('cleans up the partial index when a document id is invalid', async () => {
    const engineWithIds = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
      batchKeyField: 'location',
    });
    const indexer = await engineWithIds.getIndexer('docs');

    await expect(
      new Promise<void>((resolve, reject) => {
        indexer.on('error', reject);
        indexer.on('finish', resolve);
        indexer.write({ title: 'bad', text: '', location: { id: 1 } } as any);
        indexer.end();
      }),
    ).rejects.toThrow(/Invalid document id for batchKeyField 'location'/);

    await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
    expect(wrapper.updateAliases).not.toHaveBeenCalled();
    expect(wrapper.deleteIndex).toHaveBeenCalledWith({
      index: expect.stringMatching(/^docs-index__\d+$/),
    });
  });

  it('does not log document values when an invalid id fails indexing', async () => {
    const engineWithIds = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
      batchKeyField: 'location',
    });
    const indexer = await engineWithIds.getIndexer('docs');
    const document = {
      title: 'private-title-sentinel',
      text: 'private-text-sentinel',
      location: { value: 'private-id-sentinel' },
    };

    await expect(
      new Promise<void>((resolve, reject) => {
        indexer.on('error', reject);
        indexer.on('finish', resolve);
        indexer.write(document as any);
        indexer.end();
      }),
    ).rejects.toThrow(/Invalid document id for batchKeyField 'location'/);

    await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
    expect(engineLogger().error.mock.calls).toEqual([
      [
        'Failed to index documents for type docs',
        { errorType: 'InvalidDocumentIdError' },
      ],
    ]);
  });

  it('cleans up the new index when the alias update itself fails', async () => {
    wrapper.updateAliases.mockRejectedValueOnce(
      new Error('alias update failed'),
    );

    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
    expect(wrapper.deleteIndex).toHaveBeenCalledWith({
      index: expect.stringMatching(/^docs-index__\d+$/),
    });
    expect(wrapper.deleteIndex).not.toHaveBeenCalledWith({
      index: 'docs-index__100',
    });
  });
});

describe('OpenSearch alias reconciliation after ambiguous failures', () => {
  const alias = 'docs__search';
  let newIndex: string | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    wrapper.listIndices.mockResolvedValue({ body: {} });
    wrapper.createIndex.mockImplementation(
      async ({ index: indexName }: { index: string }) => {
        newIndex = indexName;
        return { body: {} };
      },
    );
    wrapper.deleteIndex.mockResolvedValue({ body: {} });
    wrapper.getAlias.mockResolvedValue({
      body: { 'docs-index__100': { aliases: { [alias]: {} } } },
    });
    bulkResolvingWith(stats());
    newIndex = undefined;
  });

  function aliasedIndex(indexName: string) {
    return { body: { [indexName]: { aliases: { [alias]: {} } } } };
  }

  it('preserves the new index when the alias points to it after an ambiguous update error', async () => {
    wrapper.updateAliases.mockImplementation(async () => {
      // The server applied the alias change, but the response was lost.
      wrapper.getAlias.mockResolvedValue(aliasedIndex(newIndex!));
      throw new Error('socket hang up');
    });

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.getAlias.mock.calls.length > 0);
    expect(wrapper.updateAliases).toHaveBeenCalledTimes(1);
    expect(wrapper.getAlias).toHaveBeenCalledWith({
      index: 'docs-index__*',
      name: alias,
    });
    expect(wrapper.deleteIndex).not.toHaveBeenCalled();
    expect(engineLogger().warn).toHaveBeenCalledWith(
      expect.stringContaining('may have succeeded'),
    );
  });

  it('cleans up the new index when the rejected update was not applied', async () => {
    wrapper.updateAliases.mockRejectedValueOnce(new Error('connection reset'));

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
    expect(wrapper.getAlias).toHaveBeenCalledWith({
      index: 'docs-index__*',
      name: alias,
    });
    expect(wrapper.deleteIndex).toHaveBeenCalledWith({ index: newIndex });
    expect(wrapper.deleteIndex).not.toHaveBeenCalledWith({
      index: 'docs-index__100',
    });
  });

  it('does not log bulk request or response payloads', async () => {
    const bulkError = Object.assign(new Error('private-error-sentinel'), {
      name: 'ResponseError',
      meta: {
        statusCode: 500,
        body: { document: 'private-document-sentinel' },
        request: {
          headers: { authorization: 'Bearer private-token-sentinel' },
        },
      },
      toString() {
        return JSON.stringify(this.meta.body);
      },
    });
    wrapper.bulk.mockRejectedValueOnce(bulkError);

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    const indexer = await engine.getIndexer('docs');
    let emittedError: Error | undefined;
    await expect(
      new Promise<void>((resolve, reject) => {
        indexer.on('error', error => {
          emittedError = error;
          reject(error);
        });
        indexer.on('finish', resolve);
        documents.forEach(doc => indexer.write(doc));
        indexer.end();
      }),
    ).rejects.toThrow(
      'OpenSearch bulk indexing failed (ResponseError, HTTP 500)',
    );

    await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
    expect(emittedError?.toString()).not.toContain('private-document-sentinel');
    expect(emittedError?.toString()).not.toContain('private-token-sentinel');
    expect(engineLogger().error.mock.calls).toEqual([
      [
        'Failed to index documents for type docs',
        { errorType: 'ResponseError', statusCode: 500 },
      ],
    ]);
  });

  it('succeeds after a transient alias-inspection failure', async () => {
    wrapper.updateAliases.mockRejectedValueOnce(new Error('timeout'));
    wrapper.getAlias
      .mockRejectedValueOnce(new Error('cluster unavailable'))
      .mockResolvedValueOnce({
        body: { 'docs-index__100': { aliases: { [alias]: {} } } },
      });

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
    expect(wrapper.getAlias).toHaveBeenCalledTimes(2);
    expect(wrapper.deleteIndex).toHaveBeenCalledWith({ index: newIndex });
  });

  it('preserves the new index when alias inspection remains unavailable', async () => {
    wrapper.updateAliases.mockRejectedValueOnce(new Error('timeout'));
    wrapper.getAlias.mockRejectedValue(new Error('cluster unavailable'));

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.getAlias.mock.calls.length >= 3);
    expect(wrapper.deleteIndex).not.toHaveBeenCalled();
    expect(engineLogger().warn).toHaveBeenCalledWith(
      expect.stringContaining('manual reconciliation'),
    );
  });

  it('preserves indices when the alias has multiple active targets', async () => {
    wrapper.updateAliases.mockRejectedValueOnce(new Error('timeout'));
    wrapper.getAlias.mockImplementation(async () => ({
      body: {
        'docs-index__100': { aliases: { [alias]: {} } },
        ...(newIndex ? { [newIndex]: { aliases: { [alias]: {} } } } : {}),
      },
    }));

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.getAlias.mock.calls.length > 0);
    expect(wrapper.deleteIndex).not.toHaveBeenCalled();
    expect(engineLogger().warn).toHaveBeenCalledWith(
      expect.stringContaining('multiple indices'),
    );
  });

  it('preserves the new index when alias inspection returns an unexpected response', async () => {
    wrapper.updateAliases.mockRejectedValueOnce(new Error('timeout'));
    wrapper.getAlias.mockResolvedValue({ body: null } as any);

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.getAlias.mock.calls.length > 0);
    expect(wrapper.deleteIndex).not.toHaveBeenCalled();
    expect(engineLogger().warn).toHaveBeenCalledWith(
      expect.stringContaining('Unexpected alias state'),
    );
  });

  const malformedAliasResponses: Array<[string, unknown]> = [
    ['missing aliases', { 'docs-index__100': {} }],
    [
      'missing the requested alias',
      { 'docs-index__100': { aliases: { other: {} } } },
    ],
    ['null aliases', { 'docs-index__100': { aliases: null } }],
    ['array aliases', { 'docs-index__100': { aliases: [] } }],
    ['string aliases', { 'docs-index__100': { aliases: 'invalid' } }],
    ['number aliases', { 'docs-index__100': { aliases: 1 } }],
    ['boolean aliases', { 'docs-index__100': { aliases: false } }],
    [
      'null alias metadata',
      { 'docs-index__100': { aliases: { [alias]: null } } },
    ],
    [
      'undefined alias metadata',
      { 'docs-index__100': { aliases: { [alias]: undefined } } },
    ],
    [
      'string alias metadata',
      { 'docs-index__100': { aliases: { [alias]: 'invalid' } } },
    ],
    [
      'number alias metadata',
      { 'docs-index__100': { aliases: { [alias]: 1 } } },
    ],
    [
      'boolean alias metadata',
      { 'docs-index__100': { aliases: { [alias]: false } } },
    ],
    [
      'array alias metadata',
      { 'docs-index__100': { aliases: { [alias]: [] } } },
    ],
    [
      'error response with malformed nested alias metadata',
      { error: { aliases: { [alias]: null } } },
    ],
    [
      'error field with an otherwise valid-looking alias entry',
      { error: { aliases: { [alias]: {} } } },
    ],
    ['string body', 'invalid'],
    ['numeric body', 1],
    ['boolean body', false],
    ['array body', []],
  ];

  it.each(malformedAliasResponses)(
    'preserves the new index for a malformed getAlias response with %s',
    async (_description, body) => {
      wrapper.updateAliases.mockRejectedValueOnce(new Error('timeout'));
      wrapper.getAlias.mockResolvedValue({ body } as any);

      const engine = new OpenSearchSearchEngine({
        clientOptions: { node: 'http://localhost:9200' },
        logger,
      });
      await expect(index(engine)).rejects.toThrow(
        'OpenSearch alias update failed',
      );

      await waitFor(
        () =>
          wrapper.deleteIndex.mock.calls.length > 0 ||
          engineLogger().warn.mock.calls.some(([message]) =>
            String(message).includes('Unexpected alias state'),
          ),
      );
      expect(wrapper.deleteIndex).not.toHaveBeenCalled();
    },
  );

  it('cleans up the new index when the alias is verified absent', async () => {
    wrapper.updateAliases.mockRejectedValueOnce(new Error('timeout'));
    wrapper.getAlias.mockResolvedValue({ body: {} });

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
    expect(wrapper.deleteIndex).toHaveBeenCalledWith({ index: newIndex });
  });

  it('cleans up the new index when the alias lookup returns 404', async () => {
    wrapper.updateAliases.mockRejectedValueOnce(new Error('timeout'));
    wrapper.getAlias.mockRejectedValue(
      Object.assign(new Error('alias not found'), {
        name: 'ResponseError',
        meta: { statusCode: 404 },
      }),
    );

    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: 'http://localhost:9200' },
      logger,
    });
    await expect(index(engine)).rejects.toThrow(
      'OpenSearch alias update failed',
    );

    await waitFor(() => wrapper.deleteIndex.mock.calls.length > 0);
    expect(wrapper.getAlias).toHaveBeenCalledTimes(1);
    expect(wrapper.deleteIndex).toHaveBeenCalledWith({ index: newIndex });
    expect(wrapper.deleteIndex).not.toHaveBeenCalledWith({
      index: 'docs-index__100',
    });
  });
});

describe('OpenSearch bulk completion refresh', () => {
  const aossNode = 'https://backstage.eu-west-1.aoss.amazonaws.com';
  const esNode = 'https://search-backstage.eu-west-1.es.amazonaws.com';

  beforeEach(() => {
    jest.clearAllMocks();
    wrapper.bulk.mockReturnValue(Promise.resolve(stats()));
  });

  async function refreshOptionFor(engine: OpenSearchSearchEngine) {
    await engine.getIndexer('docs');
    return wrapper.bulk.mock.calls[0][0].refreshOnCompletion;
  }

  it('does not request a refresh for an inferred Serverless service', async () => {
    const engine = await OpenSearchSearchEngine.fromConfig({
      config: new ConfigReader({
        search: { opensearch: { provider: 'aws', node: aossNode } },
      }),
      logger,
    });

    await expect(refreshOptionFor(engine)).resolves.toBe(false);
  });

  it('does not request a refresh for an explicit Serverless service', async () => {
    const engine = await OpenSearchSearchEngine.fromConfig({
      config: new ConfigReader({
        search: {
          opensearch: { provider: 'aws', node: aossNode, service: 'aoss' },
        },
      }),
      logger,
    });

    await expect(refreshOptionFor(engine)).resolves.toBe(false);
  });

  it('does not request a refresh when skipRefresh is explicitly true', async () => {
    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: aossNode, service: 'aoss' },
      logger,
      skipRefresh: true,
    });

    await expect(refreshOptionFor(engine)).resolves.toBe(false);
  });

  it('does not request a refresh when skipRefresh is explicitly false on Serverless', async () => {
    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: aossNode, service: 'aoss' },
      logger,
      skipRefresh: false,
    });

    await expect(refreshOptionFor(engine)).resolves.toBe(false);
  });

  it('requests a refresh for a standard managed cluster', async () => {
    const engine = new OpenSearchSearchEngine({
      clientOptions: { node: esNode, service: 'es' },
      logger,
    });

    await expect(refreshOptionFor(engine)).resolves.toEqual(
      expect.stringMatching(/^docs-index__\d+$/),
    );
  });

  it('honors explicit refresh options for a standard managed cluster', async () => {
    const withRefresh = new OpenSearchSearchEngine({
      clientOptions: { node: esNode, service: 'es' },
      logger,
      skipRefresh: false,
    });
    await expect(refreshOptionFor(withRefresh)).resolves.toEqual(
      expect.stringMatching(/^docs-index__\d+$/),
    );

    jest.clearAllMocks();
    wrapper.bulk.mockReturnValue(Promise.resolve(stats()));
    const withoutRefresh = new OpenSearchSearchEngine({
      clientOptions: { node: esNode, service: 'es' },
      logger,
      skipRefresh: true,
    });
    await expect(refreshOptionFor(withoutRefresh)).resolves.toBe(false);
  });

  it('honors an explicit service override that changes refresh behaviour', async () => {
    const engine = await OpenSearchSearchEngine.fromConfig({
      config: new ConfigReader({
        search: {
          opensearch: { provider: 'aws', node: aossNode, service: 'es' },
        },
      }),
      logger,
    });

    await expect(refreshOptionFor(engine)).resolves.toEqual(
      expect.stringMatching(/^docs-index__\d+$/),
    );
  });
});
