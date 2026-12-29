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

import type { Entity } from '@backstage/catalog-model';

/**
 * The catalog of the apps in the posts about the catalog and search blueprints. A real catalog
 * reads entities like these from `catalog-info.yaml` files, and adds the relations.
 */
export const entities: Entity[] = [
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      namespace: 'default',
      name: 'shop-frontend',
      title: 'Shop frontend',
      description: 'The website of the shop.',
      tags: ['react', 'typescript'],
      annotations: {
        'example.com/chat-channel': 'shop-frontend',
        'example.com/uptime': '99.95',
      },
      links: [{ url: 'https://example.com/shop', title: 'Shop', icon: 'web' }],
    },
    spec: { type: 'website', lifecycle: 'production', owner: 'user:development/guest', system: 'examples' },
    relations: [
      { type: 'ownedBy', targetRef: 'group:default/team-web' },
      { type: 'partOf', targetRef: 'system:default/examples' },
      { type: 'dependsOn', targetRef: 'component:default/shop-api' },
    ],
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      namespace: 'default',
      name: 'shop-api',
      title: 'Shop API',
      description: 'Products, carts and orders.',
      tags: ['java'],
      annotations: {
        'example.com/chat-channel': 'shop-backend',
        'example.com/uptime': '99.99',
      },
      links: [{ url: 'https://example.com/shop/api', title: 'API reference', icon: 'docs' }],
    },
    spec: { type: 'service', lifecycle: 'production', owner: 'group:default/team-backend', system: 'examples' },
    relations: [
      { type: 'ownedBy', targetRef: 'group:default/team-backend' },
      { type: 'partOf', targetRef: 'system:default/examples' },
      { type: 'dependsOn', targetRef: 'component:default/invoice-worker' },
      { type: 'dependencyOf', targetRef: 'component:default/shop-frontend' },
    ],
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      namespace: 'default',
      name: 'invoice-worker',
      title: 'Invoice worker',
      description: 'Writes an invoice for every order.',
      tags: ['go'],
    },
    spec: { type: 'service', lifecycle: 'experimental', owner: 'group:default/team-backend', system: 'examples' },
    relations: [
      { type: 'ownedBy', targetRef: 'group:default/team-backend' },
      { type: 'partOf', targetRef: 'system:default/examples' },
      { type: 'dependencyOf', targetRef: 'component:default/shop-api' },
    ],
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'System',
    metadata: {
      namespace: 'default',
      name: 'examples',
      title: 'Examples',
      description: 'The example shop: its website, its API and the services behind it.',
      links: [{ url: 'https://example.com/shop/docs', title: 'Docs', icon: 'docs' }],
    },
    spec: { owner: 'group:default/team-backend' },
    relations: [
      { type: 'ownedBy', targetRef: 'group:default/team-backend' },
      { type: 'hasPart', targetRef: 'component:default/shop-frontend' },
      { type: 'hasPart', targetRef: 'component:default/shop-api' },
      { type: 'hasPart', targetRef: 'component:default/invoice-worker' },
    ],
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Group',
    metadata: { namespace: 'default', name: 'team-web', title: 'Team Web' },
    spec: { type: 'team', children: [] },
    relations: [{ type: 'ownerOf', targetRef: 'component:default/shop-frontend' }],
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Group',
    metadata: { namespace: 'default', name: 'team-backend', title: 'Team Backend' },
    spec: { type: 'team', children: [] },
    relations: [
      { type: 'ownerOf', targetRef: 'system:default/examples' },
      { type: 'ownerOf', targetRef: 'component:default/shop-api' },
      { type: 'ownerOf', targetRef: 'component:default/invoice-worker' },
    ],
  },
];
