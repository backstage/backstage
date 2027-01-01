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

import { BaseConnection, errors } from '@elastic/elasticsearch';
import { escapeRegExp } from 'lodash';

type Pattern = { method: string; path: string };
type Handler = (request: Pattern & { body: any }) => unknown;

/**
 * Answers requests from the Elasticsearch client. Paths can contain `:name` for
 * one segment, and `*` for anything. The first added match is used.
 */
export class MockElasticsearch {
  #mocks: Array<Pattern & { handler: Handler }> = [];

  add(pattern: Pattern, handler: Handler) {
    this.#mocks.push({ ...pattern, handler });
  }

  clear(pattern: Pattern) {
    this.#mocks = this.#mocks.filter(
      m => m.method !== pattern.method || m.path !== pattern.path,
    );
  }

  clearAll() {
    this.#mocks = [];
  }

  getConnection(): typeof BaseConnection {
    const respond = (request: Parameters<Handler>[0]) => {
      const mock = this.#mocks.find(
        m => m.method === request.method && matches(m.path, request.path),
      );
      if (!mock) {
        return { statusCode: 404, body: { error: 'Mock not found', request } };
      }
      const result = mock.handler(request);
      return result instanceof errors.ResponseError
        ? { statusCode: result.statusCode, body: result.body }
        : { statusCode: 200, body: result };
    };

    return class MockConnection extends BaseConnection {
      async request({ method, path, body, headers }: any): Promise<any> {
        const isBulk = headers?.['content-type']?.includes('x-ndjson');
        const response = respond({
          method,
          path: decodeURIComponent(path),
          body: isBulk
            ? body
                .trim()
                .split('\n')
                .map((line: string) => JSON.parse(line))
            : body && JSON.parse(body),
        });
        return {
          statusCode: response.statusCode,
          body: JSON.stringify(response.body),
          headers: {
            'content-type': 'application/json',
            'x-elastic-product': 'Elasticsearch',
          },
        };
      }
    };
  }
}

function matches(pattern: string, path: string) {
  const regex = escapeRegExp(pattern)
    .replace(/:\w+/g, '[^/]+')
    .replaceAll('\\*', '.*');
  return new RegExp(`^${regex}$`).test(path);
}
