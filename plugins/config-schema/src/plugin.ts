/*
 * Copyright 2021 The Backstage Authors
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
import { JSX } from 'react';
import { rootRouteRef } from './routes';

import {
  createPlugin,
  createRoutableExtension,
} from '@backstage/core-plugin-api';

/** @public */
export const configSchemaPlugin = createPlugin({
  id: 'config-schema',
  routes: {
    root: rootRouteRef,
  },
});

/** @public */
export const ConfigSchemaPage: () => JSX.Element = configSchemaPlugin.provide(
  createRoutableExtension({
    name: 'ConfigSchemaPage',
    component: () =>
      import('./components/ConfigSchemaPage').then(m => m.ConfigSchemaPage),
    mountPoint: rootRouteRef,
  }),
);
