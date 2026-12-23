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
import { catalogLocationsExtensionPoint } from '@backstage/plugin-catalog-node';

export default createBackendModule({
  pluginId: 'catalog',
  moduleId: 'e2e-file-locations',
  register(reg) {
    reg.registerInit({
      deps: {
        locations: catalogLocationsExtensionPoint,
        httpRouter: coreServices.httpRouter,
      },
      async init({ locations, httpRouter }) {
        const token = process.env.CATALOG_FILE_E2E_TOKEN;
        if (!token) {
          throw new Error('Missing catalog file E2E token');
        }
        httpRouter.use((req, res, next) => {
          if (
            req.method !== 'GET' &&
            (req.path === '/locations' || req.path.startsWith('/locations/')) &&
            req.headers['x-catalog-file-e2e-token'] !== token
          ) {
            res.status(403).end();
            return;
          }
          next();
        });
        locations.setAllowedLocationTypes(['url', 'file']);
      },
    });
  },
});
