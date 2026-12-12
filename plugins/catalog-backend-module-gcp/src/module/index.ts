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
 * Each feature is only installed when it's configured: the GKE entity
 * provider with `catalog.providers.gcp.gke`, and publishing entity changes to
 * Google Pub/Sub with `catalog.changes.googlePubSubPublisher`.
 *
 * @public
 */
export default createBackendFeatureLoader({
  deps: { config: coreServices.rootConfig },
  *loader({ config }) {
    if (config.has('catalog.providers.gcp.gke')) {
      yield catalogModuleGcpGkeEntityProvider;
    }
    if (
      config.has('catalog.changes.googlePubSubPublisher') &&
      config.getOptionalBoolean(
        'catalog.changes.googlePubSubPublisher.enabled',
      ) !== false
    ) {
      yield catalogModuleGooglePubSubEntityChangesPublisher;
    }
  },
});
