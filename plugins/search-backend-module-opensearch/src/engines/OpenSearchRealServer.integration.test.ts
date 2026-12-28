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

/**
 * Real-server integration tests. These are opt-in because they need a running
 * OpenSearch server:
 *
 *   docker run -d --name backstage-os-test \
 *     -e discovery.type=single-node -e DISABLE_SECURITY_PLUGIN=true \
 *     -e DISABLE_INSTALL_DEMO_CONFIG=true -p 9201:9200 \
 *     opensearchproject/opensearch:2.19.2
 *
 *   OPENSEARCH_TEST_NODE=http://localhost:9201 OPENSEARCH_TEST_VERSION=2 \
 *     CI=1 yarn test plugins/search-backend-module-opensearch/src/engines/OpenSearchRealServer.integration.test.ts
 *
 * Clean up with `docker rm -f backstage-os-test`. The same suite runs against
 * OpenSearch 3.x by setting OPENSEARCH_TEST_VERSION=3 and pointing
 * OPENSEARCH_TEST_NODE at a 3.x server, for example:
 *
 *   docker run -d --name backstage-os3-test \
 *     -e discovery.type=single-node -e DISABLE_SECURITY_PLUGIN=true \
 *     -e DISABLE_INSTALL_DEMO_CONFIG=true -p 9203:9200 \
 *     opensearchproject/opensearch:3.3.2
 *
 * For a secured cluster, additionally set OPENSEARCH_TEST_USERNAME and
 * OPENSEARCH_TEST_PASSWORD, and OPENSEARCH_TEST_CA to the path of a PEM CA
 * file passed to the client through the `ssl.ca` option. Certificate
 * verification stays enabled. OPENSEARCH_TEST_API_KEY instead sends an `ApiKey`
 * authorization header; API keys require OpenSearch 3.7 or later with API
 * tokens enabled in the security configuration, and are not available on 2.x.
 */
import { mockServices } from '@backstage/backend-test-utils';
import type { IndexableDocument } from '@backstage/plugin-search-common';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { OpenSearchClientWrapper } from './OpenSearchClientWrapper';
import { OpenSearchSearchEngine } from './OpenSearchSearchEngine';
import type { OpenSearchClientOptions } from './OpenSearchClientOptions';

jest.setTimeout(180000);

const node = process.env.OPENSEARCH_TEST_NODE;
const version = process.env.OPENSEARCH_TEST_VERSION ?? '2';
const username = process.env.OPENSEARCH_TEST_USERNAME;
const password = process.env.OPENSEARCH_TEST_PASSWORD;
const apiKey = process.env.OPENSEARCH_TEST_API_KEY;
const ca = process.env.OPENSEARCH_TEST_CA
  ? readFileSync(process.env.OPENSEARCH_TEST_CA, 'utf8')
  : undefined;
if (node && version !== '2' && version !== '3') {
  throw new Error(
    `OPENSEARCH_TEST_VERSION must be 2 or 3, got '${version}'. This suite has no OpenSearch 1.x coverage.`,
  );
}
if (node && Boolean(username) !== Boolean(password)) {
  throw new Error(
    'OPENSEARCH_TEST_USERNAME and OPENSEARCH_TEST_PASSWORD must be set together.',
  );
}

function clientOptions(): OpenSearchClientOptions {
  const options: OpenSearchClientOptions = { node: node! };
  if (apiKey) {
    options.headers = { Authorization: `ApiKey ${apiKey}` };
  } else if (username) {
    options.auth = { username, password: password! };
  }
  if (ca) {
    options.ssl = { ca, rejectUnauthorized: true };
  }
  return options;
}
if (!node) {
  // Deliberately visible: a skipped integration suite must not look like a pass.
  console.warn(
    'OpenSearch real-server tests skipped: set OPENSEARCH_TEST_NODE to a running server to execute them.',
  );
}
const describeReal = node ? describe : describe.skip;

const prefix = `it-${Date.now()}-${randomUUID().slice(0, 8)}-`;
const logger = mockServices.logger.mock();

function newEngine(wrapper: OpenSearchClientWrapper, batchKeyField?: string) {
  void wrapper;
  return new OpenSearchSearchEngine({
    clientOptions: clientOptions(),
    logger,
    indexPrefix: prefix,
    batchKeyField,
  });
}

async function runIndexing(
  engine: OpenSearchSearchEngine,
  documents: IndexableDocument[],
) {
  const indexer = await engine.getIndexer('docs');
  await new Promise<void>((resolve, reject) => {
    indexer.on('error', reject);
    indexer.on('finish', resolve);
    documents.forEach(doc => indexer.write(doc));
    indexer.end();
  });
}

describeReal('real OpenSearch server', () => {
  let wrapper: OpenSearchClientWrapper;
  let client: any;
  let serverVersion: string;

  beforeAll(async () => {
    wrapper = OpenSearchClientWrapper.fromClientOptions(clientOptions());
    client = (wrapper as any).client;
    const info = await client.info();
    serverVersion = info.body.version.number;
  });

  afterAll(async () => {
    try {
      await client.indices.delete({ index: `${prefix}*` });
    } catch {
      // nothing to clean up
    }
    await client.close();
  });

  it('connects to the expected server version', () => {
    expect(serverVersion).toMatch(version === '3' ? /^3\./ : /^2\./);
  });

  it('connects and creates an indexed alias', async () => {
    const engine = newEngine(wrapper);
    await runIndexing(engine, [
      { title: 'hello world', text: 'first', location: 'url:1' },
    ]);
    expect(
      (await client.indices.existsAlias({ name: `${prefix}docs__search` }))
        .body,
    ).toBe(true);
  });

  it('indexes custom ids, filters, paginates and rotates aliases', async () => {
    const engine = newEngine(wrapper, 'location');
    const documents = [
      {
        title: 'hello world',
        text: 'first',
        location: 'url:a',
        enabled: false,
      },
      {
        title: 'hello world',
        text: 'second',
        location: 'url:b',
        enabled: true,
      },
      {
        title: 'unrelated',
        text: 'third',
        location: 'url:c',
        enabled: false,
      },
    ] as unknown as IndexableDocument[];

    await runIndexing(engine, documents);

    const alias = `${prefix}docs__search`;
    expect((await client.get({ index: alias, id: 'url:a' })).body._id).toBe(
      'url:a',
    );

    const filtered = await engine.query({
      term: 'hello',
      filters: { enabled: false },
    });
    expect(filtered.numberOfResults).toBe(1);
    expect(filtered.results[0].document.location).toBe('url:a');

    const matchAll = await engine.query({
      term: '',
      filters: { enabled: false },
    });
    expect(matchAll.numberOfResults).toBe(2);

    const first = await engine.query({ term: 'hello', pageLimit: 1 });
    const second = await engine.query({
      term: 'hello',
      pageLimit: 1,
      pageCursor: first.nextPageCursor,
    });
    expect(first.results[0].document.location).not.toBe(
      second.results[0].document.location,
    );

    const before = await client.indices.getAlias({ name: alias });
    const previousIndex = Object.keys(before.body)[0];
    await runIndexing(engine, [documents[0]]);
    const after = await client.indices.getAlias({ name: alias });
    expect(Object.keys(after.body)[0]).not.toBe(previousIndex);
    expect((await client.indices.exists({ index: previousIndex })).body).toBe(
      true,
    );
  });

  it('preserves the active index after an ambiguous alias-update error', async () => {
    const engine = newEngine(wrapper);
    const original = OpenSearchClientWrapper.prototype.updateAliases;
    const spy = jest
      .spyOn(OpenSearchClientWrapper.prototype, 'updateAliases')
      .mockImplementation(function applyThenFail(
        this: OpenSearchClientWrapper,
        options,
      ) {
        return original.call(this, options).then(() => {
          throw new Error('simulated lost response after alias update');
        });
      });

    try {
      await expect(
        runIndexing(engine, [
          { title: 'second run', text: '', location: 'url:9' },
        ]),
      ).rejects.toThrow('OpenSearch alias update failed');
    } finally {
      spy.mockRestore();
    }

    const alias = `${prefix}docs__search`;
    const targets = Object.keys(
      (await client.indices.getAlias({ name: alias })).body,
    );
    expect(targets).toHaveLength(1);
    expect((await client.indices.exists({ index: targets[0] })).body).toBe(
      true,
    );
  });
});
