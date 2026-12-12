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
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { catalogEntityChangesExtensionPoint } from '@backstage/plugin-catalog-node/alpha';
import { GooglePubSubEntityChangesPublisher } from './GooglePubSubEntityChangesPublisher';

/**
 * Publishes catalog entity changes to a Google Pub/Sub topic, configured with
 * `catalog.changesConsumingGooglePubSubPublisher`.
 *
 * @alpha
 */
export const catalogModuleGooglePubSubEntityChangesPublisher =
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'google-pubsub-entity-changes-publisher',
    register(env) {
      env.registerInit({
        deps: {
          config: coreServices.rootConfig,
          logger: coreServices.logger,
          lifecycle: coreServices.lifecycle,
          entityChanges: catalogEntityChangesExtensionPoint,
        },
        async init({ config, logger, lifecycle, entityChanges }) {
          const publisher = GooglePubSubEntityChangesPublisher.fromConfig({
            config,
            logger,
          });
          if (!publisher) {
            return;
          }
          entityChanges.addConsumer(publisher);
          lifecycle.addShutdownHook(() => publisher.close());
        },
      });
    },
  });
