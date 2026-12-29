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

// eslint-disable-next-line @backstage/no-relative-monorepo-imports
import preview from '../../../../../.storybook/preview';
import { BUIProvider, Link } from '@backstage/ui';
import { StructuredMetadataTable } from '.';

const meta = preview.meta({
  title: 'Backstage UI DevX/StructuredMetadataTable',
  component: StructuredMetadataTable,
  args: {
    metadata: {
      serviceName: 'Orders',
      owner: <Link href="/catalog/default/group/payments">Payments</Link>,
      environments: [
        { name: 'Production', ready: true },
        { name: 'Staging', ready: false },
      ],
    },
  },
  decorators: [
    Story => (
      <BUIProvider>
        <Story />
      </BUIProvider>
    ),
  ],
});

export const Default = meta.story({});
export const Review = meta.story({
  args: {
    dense: false,
    metadata: {
      'API name': 'orders',
      'API token': '******',
      Regions: ['us-east', 'eu-west'],
    },
    options: { titleFormat: key => key },
  },
});
export const Kubernetes = meta.story({
  args: {
    metadata: {
      name: 'orders',
      spec: { replicas: 3, selector: { matchLabels: { app: 'orders' } } },
    },
    options: { nestedValuesAsYaml: true },
  },
});

export const Deployment = meta.story({
  args: {
    metadata: {
      'API name': 'Orders',
      'Deployment environments': [
        { Name: 'Production', Ready: true },
        { Name: 'Staging', Ready: false },
      ],
      'Resource configuration and runtime settings': {
        'App name': 'orders',
        Limits: { CPU: 1, Memory: '1Gi' },
        Ports: [80, 443],
      },
      'Automatic retries enabled': true,
      'Public access': false,
    },
    options: { titleFormat: key => key },
  },
});
