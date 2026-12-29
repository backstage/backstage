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

export const preview = `<StructuredMetadataTable
  metadata={{
    serviceName: 'Orders',
    environments: [
      { name: 'Production', ready: true },
      { name: 'Staging', ready: false },
    ],
    config: { limits: { cpu: 1, memory: '1Gi' }, ports: [80, 443] },
  }}
/>`;

export const usage = `import { StructuredMetadataTable } from '@backstage/ui-devx';

<StructuredMetadataTable
  metadata={{ 'API name': 'Orders', 'API version': 'v2' }}
  options={{ titleFormat: key => key }}
/>`;

export const yaml = `<StructuredMetadataTable
  metadata={{
    name: 'orders',
    spec: { replicas: 3, selector: { matchLabels: { app: 'orders' } } },
  }}
  options={{ nestedValuesAsYaml: true }}
/>`;
