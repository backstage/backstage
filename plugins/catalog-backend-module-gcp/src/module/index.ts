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
  createBackendFeatureLoader,
} from '@backstage/backend-plugin-api';
import { catalogModuleGcpGkeEntityProvider } from './catalogModuleGcpGkeEntityProvider';
import { catalogModuleGooglePubSubEntityChangesPublisher } from '../entityChanges/module';

/**
 * Installs the GCP catalog features that are configured.
 *
 * @remarks
 *
 * The GKE entity provider is installed when it's configured, or when nothing
 * else is, so that a missing configuration is still reported. Publishing
 * entity changes to Google Pub/Sub is installed when it's configured.
 *
 * @public
 */
export default createBackendFeatureLoader({
  deps: { config: coreServices.rootConfig },
  *loader({ config }) {
    const pubSub = config.has('catalog.changesConsumingGooglePubSubPublisher');
    if (config.has('catalog.providers.gcp.gke') || !pubSub) {
      yield catalogModuleGcpGkeEntityProvider;
    }
    if (pubSub) {
      yield catalogModuleGooglePubSubEntityChangesPublisher;
    }
  },
});
