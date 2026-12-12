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

import Mock from '@short.io/opensearch-mock';
import { createServer } from 'node:https';
import type { AddressInfo } from 'node:net';
import {
  TEST_CA_CERT,
  TEST_SERVER_CERT,
  TEST_SERVER_KEY,
} from './__fixtures__/tlsCertificates';
import { OpenSearchClientWrapper } from './OpenSearchClientWrapper';

async function withTlsServer(fn: (node: string) => Promise<void>) {
  const server = createServer(
    { key: TEST_SERVER_KEY, cert: TEST_SERVER_CERT },
    (_req, res) => {
      res.writeHead(200, {
        'content-type': 'application/json',
        connection: 'close',
      });
      res.end(
        JSON.stringify({
          took: 1,
          timed_out: false,
          hits: { total: { value: 0 }, hits: [] },
        }),
      );
    },
  );
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`https://localhost:${port}`);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close(error => (error ? reject(error) : resolve())),
    );
  }
}

describe('OpenSearchClientWrapper with a real TLS server', () => {
  it('accepts a certificate signed by the configured private CA', async () => {
    await withTlsServer(async node => {
      const wrapper = OpenSearchClientWrapper.fromClientOptions({
        node,
        maxRetries: 0,
        ssl: { ca: TEST_CA_CERT, rejectUnauthorized: true },
      });
      try {
        await expect(
          wrapper.search({
            index: 'docs__search',
            body: { query: { match_all: {} } },
          }),
        ).resolves.toBeDefined();
      } finally {
        await (wrapper as any).client.close();
      }
    });
  });

  it('rejects an untrusted certificate with validation enabled', async () => {
    await withTlsServer(async node => {
      const wrapper = OpenSearchClientWrapper.fromClientOptions({
        node,
        maxRetries: 0,
      });
      try {
        await expect(
          wrapper.search({
            index: 'docs__search',
            body: { query: { match_all: {} } },
          }),
        ).rejects.toThrow(/certificate|self.signed|unable to verify/i);
      } finally {
        await (wrapper as any).client.close();
      }
    });
  });
});

describe('OpenSearchClientWrapper with a mocked HTTP layer', () => {
  it('builds a real search request and parses the OpenSearch response', async () => {
    const mock = new Mock();
    const search = jest.fn(() => ({
      took: 1,
      timed_out: false,
      hits: {
        total: { value: 1, relation: 'eq' },
        hits: [
          {
            _index: 'docs-index__1',
            _source: { title: 'Hello' },
            _score: 1,
          },
        ],
      },
    }));
    mock.add(
      { method: ['GET', 'POST'], path: '/docs__search/_search' },
      search,
    );

    const wrapper = OpenSearchClientWrapper.fromClientOptions({
      node: 'http://localhost:9200',
      // The mock provides a Connection implementation for the real client.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Connection: mock.getConnection() as any,
    });

    const result = await wrapper.search({
      index: 'docs__search',
      body: { query: { match_all: {} } },
    });

    expect(search).toHaveBeenCalledTimes(1);
    expect(result.body.hits.hits[0]._source).toEqual({ title: 'Hello' });
    expect(result.statusCode).toBe(200);
  });

  it('passes a configured private CA into the real client TLS connection', () => {
    const ca =
      '-----BEGIN CERTIFICATE-----\nprivate-ca\n-----END CERTIFICATE-----';
    const wrapper = OpenSearchClientWrapper.fromClientOptions({
      node: 'https://opensearch.internal:9200',
      ssl: { ca, rejectUnauthorized: true },
    });

    const connection = (wrapper as any).client.connectionPool.getConnection();
    expect(connection.ssl).toEqual(
      expect.objectContaining({ ca, rejectUnauthorized: true }),
    );
  });

  it('keeps normal certificate validation enabled by default', () => {
    const wrapper = OpenSearchClientWrapper.fromClientOptions({
      node: 'https://opensearch.internal:9200',
    });

    const connection = (wrapper as any).client.connectionPool.getConnection();
    expect(connection.ssl ?? {}).not.toEqual(
      expect.objectContaining({ rejectUnauthorized: false }),
    );
  });

  it('creates and deletes indices through the real client', async () => {
    const mock = new Mock();
    const create = jest.fn(() => ({
      acknowledged: true,
      index: 'docs-index__1',
    }));
    const remove = jest.fn(() => ({
      acknowledged: true,
      index: 'docs-index__1',
    }));
    mock.add({ method: 'PUT', path: '/:index' }, create);
    mock.add({ method: 'DELETE', path: '/:index' }, remove);

    const wrapper = OpenSearchClientWrapper.fromClientOptions({
      node: 'http://localhost:9200',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Connection: mock.getConnection() as any,
    });

    await wrapper.createIndex({ index: 'docs-index__1' });
    await wrapper.deleteIndex({ index: 'docs-index__1' });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PUT',
        path: '/docs-index__1',
      }),
    );
    expect(remove).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'DELETE',
        path: '/docs-index__1',
      }),
    );
  });
});
