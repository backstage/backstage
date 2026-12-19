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

import { CatalogApi } from '@backstage/catalog-client';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { TestApiProvider, wrapInTestApp } from '@backstage/test-utils';
import { ButtonLink } from '@backstage/ui';
import { RiExternalLinkLine } from '@remixicon/react';
import { ComponentType, useState } from 'react';
import { catalogApiRef } from '../../api';
import {
  defaultEntityPresentation,
  EntityPresentationApi,
  entityPresentationApiRef,
} from '../../apis';
import { catalogApiMock } from '../../testUtils';
import { EntitySelectionPicker } from './EntitySelectionPicker';

// A largish catalog behind a slow API, to show paging and loading states
const entities: Entity[] = [
  ...Array.from({ length: 350 }, (_, index) => ({
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'User',
    metadata: {
      name: `person-${String(index + 1).padStart(3, '0')}`,
      title: `Developer ${index + 1}`,
    },
  })),
  ...Array.from({ length: 150 }, (_, index) => ({
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Group',
    metadata: {
      name: `team-${String(index + 1).padStart(3, '0')}`,
      title: `Engineering team ${index + 1}`,
    },
  })),
];

const catalogApi = catalogApiMock({ entities });
const queryEntities = catalogApi.queryEntities.bind(catalogApi);
catalogApi.queryEntities = (async (
  ...args: Parameters<CatalogApi['queryEntities']>
) => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return queryEntities(...args);
}) as CatalogApi['queryEntities'];

// Shows titles for selected refs, like the catalog plugin's presentation API
const entitiesByRef = new Map(entities.map(e => [stringifyEntityRef(e), e]));
const presentationApi: EntityPresentationApi = {
  forEntity(entityOrRef, context) {
    const entity =
      typeof entityOrRef === 'string'
        ? entitiesByRef.get(entityOrRef) ?? entityOrRef
        : entityOrRef;
    const snapshot = defaultEntityPresentation(entity, context);
    return { snapshot, promise: Promise.resolve(snapshot) };
  },
};

export default {
  title: 'Catalog /EntitySelectionPicker',
  decorators: [
    (Story: ComponentType<{}>) =>
      wrapInTestApp(
        <TestApiProvider
          apis={[
            [catalogApiRef, catalogApi],
            [entityPresentationApiRef, presentationApi],
          ]}
        >
          <div style={{ maxWidth: 400 }}>
            <Story />
          </div>
        </TestApiProvider>,
      ),
  ],
  tags: ['!manifest'],
};

export const SingleOwner = () => {
  const [value, setValue] = useState<string[]>([]);
  return (
    <EntitySelectionPicker
      label="Owner"
      popupTitle="Choose owner"
      catalogFilter={{ kind: ['User', 'Group'] }}
      defaultKind="Group"
      value={value}
      onChange={setValue}
    />
  );
};

export const MultipleUsers = () => {
  const [value, setValue] = useState<string[]>([
    'user:default/person-001',
    'user:default/person-002',
  ]);
  return (
    <EntitySelectionPicker
      label="Reviewers"
      popupTitle="Choose reviewers"
      multiple
      maxItems={5}
      catalogFilter={{ kind: 'User' }}
      defaultKind="User"
      value={value}
      onChange={setValue}
    />
  );
};

export const InlineGroups = () => {
  const [value, setValue] = useState<string[]>([
    'group:default/team-001',
    'group:default/team-002',
    'group:default/team-003',
  ]);
  return (
    <EntitySelectionPicker
      label="Teams"
      popupTitle="Choose teams"
      multiple
      itemLayout="inline"
      catalogFilter={{ kind: 'Group' }}
      defaultKind="Group"
      value={value}
      onChange={setValue}
    />
  );
};

export const AllowMissingEntities = () => {
  const [value, setValue] = useState<string[]>([
    'user:default/person-001',
    'user:default/not-in-catalog',
  ]);
  return (
    <EntitySelectionPicker
      label="Notify"
      popupTitle="Choose people to notify"
      multiple
      allowMissingEntities
      catalogFilter={{ kind: 'User' }}
      defaultKind="User"
      value={value}
      onChange={setValue}
    />
  );
};

export const AppliedOnClose = () => {
  const [value, setValue] = useState<string[]>([]);
  return (
    <>
      <EntitySelectionPicker
        label="Owner filter"
        popupTitle="Filter by owner"
        multiple
        applyChanges="onClose"
        catalogFilter={{ kind: 'Group' }}
        defaultKind="Group"
        value={value}
        onChange={setValue}
        footer={
          <ButtonLink
            variant="tertiary"
            size="small"
            href="/catalog?filters[kind]=group"
            iconStart={<RiExternalLinkLine />}
          >
            Browse all groups
          </ButtonLink>
        }
        emptyState="No groups match this search"
      />
      <div>Applied: {value.length ? value.join(', ') : 'nothing'}</div>
    </>
  );
};
