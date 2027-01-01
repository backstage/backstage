/*
 * Copyright 2020 The Backstage Authors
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
import {
  createComponentExtension,
  createPlugin,
} from '@backstage/core-plugin-api';
import { catalogIndexRouteRef } from './routes';
import type { EntityRelationAggregation } from './components';

/** @public */
export const orgPlugin = createPlugin({
  id: 'org',
  externalRoutes: {
    catalogIndex: catalogIndexRouteRef,
  },
});

/** @public */
export const EntityGroupProfileCard: (props: {
  showLinks?: boolean;
}) => JSX.Element = orgPlugin.provide(
  createComponentExtension({
    name: 'EntityGroupProfileCard',
    component: {
      lazy: () => import('./components').then(m => m.GroupProfileCard),
    },
  }),
);

/** @public */
export const EntityMembersListCard: (props: {
  memberDisplayTitle?: string;
  pageSize?: number;
  showAggregateMembersToggle?: boolean;
  relationType?: string;
  relationsType?: EntityRelationAggregation;
  relationAggregation?: EntityRelationAggregation;
}) => JSX.Element = orgPlugin.provide(
  createComponentExtension({
    name: 'EntityMembersListCard',
    component: {
      lazy: () => import('./components').then(m => m.MembersListCard),
    },
  }),
);

/** @public */
export const EntityOwnershipCard: (props: {
  entityFilterKind?: string[];
  hideRelationsToggle?: boolean;
  relationsType?: EntityRelationAggregation;
  relationAggregation?: EntityRelationAggregation;
  entityLimit?: number;
}) => JSX.Element = orgPlugin.provide(
  createComponentExtension({
    name: 'EntityOwnershipCard',
    component: {
      lazy: () => import('./components').then(m => m.OwnershipCard),
    },
  }),
);

/** @public */
export const EntityUserProfileCard: (props: {
  showLinks?: boolean;
  maxRelations?: number;
  hideIcons?: boolean;
}) => JSX.Element = orgPlugin.provide(
  createComponentExtension({
    name: 'EntityUserProfileCard',
    component: {
      lazy: () => import('./components').then(m => m.UserProfileCard),
    },
  }),
);
