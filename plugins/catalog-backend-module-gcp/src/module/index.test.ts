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
  createBackendPlugin,
  coreServices,
} from '@backstage/backend-plugin-api';
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { catalogEntityChangesExtensionPoint } from '@backstage/plugin-catalog-node/alpha';
import feature from './index';

describe('catalog-backend-module-gcp', () => {
  async function start(config: object) {
    const addEntityProvider = jest.fn();
    const addConsumer = jest.fn();
    const catalog = createBackendPlugin({
      pluginId: 'catalog',
      register(reg) {
        reg.registerExtensionPoint(catalogProcessingExtensionPoint, {
          addEntityProvider,
        } as any);
        reg.registerExtensionPoint(catalogEntityChangesExtensionPoint, {
          addConsumer,
        });
        reg.registerInit({
          deps: { logger: coreServices.logger },
          async init() {},
        });
      },
    });
    await startTestBackend({
      features: [
        catalog,
        feature,
        mockServices.rootConfig.factory({ data: config }),
      ],
    });
    return { addEntityProvider, addConsumer };
  }

  it('only sets up publishing when only publishing is configured', async () => {
    const { addEntityProvider, addConsumer } = await start({
      catalog: {
        changes: {
          googlePubSubPublisher: {
            targetTopicName: 'projects/my-project/topics/my-topic',
          },
        },
      },
    });
    expect(addEntityProvider).not.toHaveBeenCalled();
    expect(addConsumer).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'google-pubsub-entity-changes-publisher' }),
    );
  });

  it('sets up nothing when nothing is configured', async () => {
    const { addEntityProvider, addConsumer } = await start({});
    expect(addEntityProvider).not.toHaveBeenCalled();
    expect(addConsumer).not.toHaveBeenCalled();
  });

  it('sets up nothing when publishing is disabled', async () => {
    const { addConsumer } = await start({
      catalog: {
        changes: {
          googlePubSubPublisher: {
            enabled: false,
            targetTopicName: 'projects/my-project/topics/my-topic',
          },
        },
      },
    });
    expect(addConsumer).not.toHaveBeenCalled();
  });

  const gke = {
    parents: ['projects/my-project/locations/-'],
    schedule: { frequency: { minutes: 10 }, timeout: { minutes: 5 } },
  };

  it('only sets up the GKE provider when only that is configured', async () => {
    const { addEntityProvider, addConsumer } = await start({
      catalog: { providers: { gcp: { gke } } },
    });
    expect(addEntityProvider).toHaveBeenCalledTimes(1);
    expect(addConsumer).not.toHaveBeenCalled();
  });

  it('sets up both when both are configured', async () => {
    const { addEntityProvider, addConsumer } = await start({
      catalog: {
        providers: { gcp: { gke } },
        changes: {
          googlePubSubPublisher: {
            targetTopicName: 'projects/my-project/topics/my-topic',
          },
        },
      },
    });
    expect(addEntityProvider).toHaveBeenCalledTimes(1);
    expect(addConsumer).toHaveBeenCalledTimes(1);
  });
});
