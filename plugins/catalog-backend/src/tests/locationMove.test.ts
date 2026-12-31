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
  coreServices,
  createServiceFactory,
} from '@backstage/backend-plugin-api';
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { CatalogClient } from '@backstage/catalog-client';
import { NotModifiedError } from '@backstage/errors';
import waitForExpect from 'wait-for-expect';
import { catalogPlugin } from '../service/CatalogPlugin';
import { locationSpecToMetadataName } from '../util/conversion';

it('imports a moved component after its previous location key is released', async () => {
  const from = 'https://example.com/services.yaml';
  const to = 'https://example.com/apps.yaml';
  const scheduler = mockServices.scheduler();
  function descriptor(name: string, title?: string) {
    return JSON.stringify({
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name, title },
      spec: { type: 'service', lifecycle: 'production', owner: 'team' },
    });
  }
  const payments = descriptor('payments');
  const files = new Map([
    [from, payments],
    [to, descriptor('reports')],
  ]);
  const reader = mockServices.urlReader.mock({
    async search(url, options) {
      const data = files.get(url)!;
      if (options?.etag === data) {
        throw new NotModifiedError();
      }
      return {
        etag: data,
        files: [{ url, content: async () => Buffer.from(data) }],
      };
    },
  });
  const backend = await startTestBackend({
    features: [
      catalogPlugin,
      reader.factory,
      createServiceFactory({
        service: coreServices.scheduler,
        deps: {},
        factory: () => scheduler,
      }),
      mockServices.rootConfig.factory({
        data: {
          catalog: {
            locations: [from, to].map(target => ({ type: 'url', target })),
          },
        },
      }),
    ],
  });
  const client = new CatalogClient({
    discoveryApi: {
      getBaseUrl: async () =>
        `http://localhost:${backend.server.port()}/api/catalog`,
    },
  });
  const refresh = (target: string) =>
    client.refreshEntity(
      `location:default/${locationSpecToMetadataName({ type: 'url', target })}`,
    );
  const component = (name: string) =>
    client.getEntityByRef(`component:default/${name}`);
  const locationOfPayments = async () =>
    (await component('payments'))?.metadata.annotations?.[
      'backstage.io/managed-by-location'
    ];

  try {
    await waitForExpect(async () => {
      expect(await locationOfPayments()).toBe(`url:${from}`);
      expect(await component('reports')).toBeDefined();
    });

    files.set(from, descriptor('orders'));
    await refresh(from);
    await waitForExpect(async () =>
      expect(await component('orders')).toBeDefined(),
    );

    // Updating an existing sibling lets us observe the destination refresh
    // without introducing another parent reference on the next run.
    files.set(to, [descriptor('reports', 'Reports'), payments].join('\n---\n'));
    await refresh(to);
    await waitForExpect(async () =>
      expect((await component('reports'))?.metadata.title).toBe('Reports'),
    );
    expect(await locationOfPayments()).toBe(`url:${from}`);

    await scheduler.triggerTask('catalog_orphan_cleanup');
    await waitForExpect(async () =>
      expect(await component('payments')).toBeUndefined(),
    );

    await refresh(to);
    await waitForExpect(async () =>
      expect(await locationOfPayments()).toBe(`url:${to}`),
    );
  } finally {
    await backend.stop();
  }
}, 30_000);
