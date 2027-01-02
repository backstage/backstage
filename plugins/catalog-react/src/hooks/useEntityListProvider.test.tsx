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

import type {
  CatalogApi,
  GetEntitiesResponse,
} from '@backstage/catalog-client';
import { Entity } from '@backstage/catalog-model';
import {
  alertApiRef,
  configApiRef,
  errorApiRef,
  identityApiRef,
  storageApiRef,
} from '@backstage/core-plugin-api';
import { translationApiRef } from '@backstage/core-plugin-api/alpha';
import { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { TestApiProvider } from '@backstage/test-utils';
import { mockApis } from '@backstage/frontend-test-utils';
import { useMountEffect } from '@react-hookz/web';
import { act, renderHook, waitFor } from '@testing-library/react';
import qs from 'qs';
import { PropsWithChildren } from 'react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { catalogApiRef } from '../api';
import { MockStarredEntitiesApi, starredEntitiesApiRef } from '../apis';
import {
  EntityKindFilter,
  EntityOrderFilter,
  EntityOwnerFilter,
  EntityTagFilter,
  EntityTextFilter,
  EntityTypeFilter,
  EntityUserFilter,
} from '../filters';
import { createDeferred } from '@backstage/types';
import { EntityFilter, EntityListPagination } from '../types';
import {
  DefaultEntityFilters,
  EntityListContextProps,
  EntityListProvider,
  NewEntityListContext,
  useEntityList,
} from './useEntityListProvider';
import { createVersionedValueMap } from '@backstage/version-bridge';

const entities: Entity[] = [
  {
    apiVersion: '1',
    kind: 'Component',
    metadata: {
      name: 'component-1',
    },
    relations: [
      {
        type: 'ownedBy',
        targetRef: 'user:default/guest',
      },
    ],
  },
  {
    apiVersion: '1',
    kind: 'Component',
    metadata: {
      name: 'component-2',
    },
  },
];

const ownershipEntityRefs = ['user:default/guest'];

const mockIdentityApi = mockApis.identity({
  userEntityRef: 'user:default/guest',
  ownershipEntityRefs,
});
async function* streamOf(response: Promise<GetEntitiesResponse>) {
  yield (await response).items;
}

const createWrapper =
  (options: {
    catalogApi: CatalogApi;
    location?: string;
    pagination: EntityListPagination;
  }) =>
  (props: PropsWithChildren) => {
    const InitialFiltersWrapper = ({ children }: PropsWithChildren) => {
      const { updateFilters } = useEntityList();

      useMountEffect(() => {
        updateFilters({ kind: new EntityKindFilter('component', 'Component') });
      });

      return <>{children}</>;
    };

    return (
      <MemoryRouter initialEntries={[options.location ?? '']}>
        <TestApiProvider
          apis={[
            [configApiRef, mockApis.config()],
            [catalogApiRef, options.catalogApi],
            [identityApiRef, mockIdentityApi],
            [storageApiRef, mockApis.storage()],
            [starredEntitiesApiRef, new MockStarredEntitiesApi()],
            [alertApiRef, mockApis.alert()],
            [translationApiRef, mockApis.translation()],
            [errorApiRef, { error$: jest.fn(), post: jest.fn() }],
          ]}
        >
          <EntityListProvider pagination={options.pagination}>
            <InitialFiltersWrapper>{props.children}</InitialFiltersWrapper>
          </EntityListProvider>
        </TestApiProvider>
      </MemoryRouter>
    );
  };

describe('<EntityListProvider />', () => {
  const origReplaceState = window.history.replaceState;
  const pagination = false;

  beforeEach(() => {
    window.history.replaceState = jest.fn();
  });
  afterEach(() => {
    window.history.replaceState = origReplaceState;
  });

  it('should send backend filters', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
    });

    expect(result.current.entities.length).toBe(2);
    expect(streamEntities).toHaveBeenCalledTimes(1);
    expect(streamEntities).toHaveBeenCalledWith({
      query: { kind: 'component' },
      orderFields: [{ field: 'metadata.name', order: 'asc' }],
      totalItems: 'exclude',
    });
  });

  it('resolves frontend filters', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
      initialProps: {
        userFilter: 'all',
      },
    });

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.owned(ownershipEntityRefs),
      }),
    );

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
      expect(result.current.entities.length).toBe(1);
      expect(streamEntities).toHaveBeenCalledTimes(1);
    });
  });

  it('ignores search text when not paginating', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
      initialProps: {
        userFilter: 'all',
      },
    });

    act(() =>
      result.current.updateFilters({
        text: new EntityTextFilter('1'),
      }),
    );

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
      expect(result.current.entities.length).toBe(1);
      expect(streamEntities).toHaveBeenCalledTimes(1);
      expect(streamEntities).toHaveBeenCalledWith({
        query: { kind: 'component' },
        orderFields: [{ field: 'metadata.name', order: 'asc' }],
        totalItems: 'exclude',
      });
    });
  });

  it('resolves query param filter values', async () => {
    const catalogApi = catalogApiMock({ entities });
    const query = qs.stringify({
      filters: { kind: 'component', type: 'service' },
    });
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({
        catalogApi,
        location: `/catalog?${query}`,
        pagination,
      }),
    });

    await waitFor(() => {
      expect(result.current.queryParameters).toBeTruthy();
    });
    expect(result.current.queryParameters).toEqual({
      kind: 'component',
      type: 'service',
    });
  });

  it('leaves out query param filter values that filter updates made stale', async () => {
    const catalogApi = catalogApiMock({ entities });
    // The same format that the provider writes, where a single value is a
    // string rather than an array
    const query = qs.stringify(
      { filters: { kind: 'component', type: 'service', tags: ['a', 'b'] } },
      { arrayFormat: 'repeat' },
    );
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({
        catalogApi,
        location: `/catalog?${query}`,
        pagination,
      }),
    });
    await waitFor(() => {
      expect(result.current.filters.kind?.value).toBe('component');
    });
    expect(result.current.queryParameters).toEqual({
      kind: 'component',
      type: 'service',
      tags: ['a', 'b'],
    });

    // Applying the values from the URL doesn't make them stale, even when
    // a single value is represented as an array
    act(() =>
      result.current.updateFilters({
        type: new EntityTypeFilter(['service']),
        tags: new EntityTagFilter(['a', 'b']),
      }),
    );
    await waitFor(() => {
      expect(result.current.filters.type?.getTypes()).toEqual(['service']);
    });
    expect(result.current.queryParameters).toEqual({
      kind: 'component',
      type: 'service',
      tags: ['a', 'b'],
    });
    const tags = result.current.queryParameters.tags;

    // Filter components that mount after this update, for example when the
    // filter layout changes, must start from the current kind filter rather
    // than the kind from page load
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('domain', 'Domain'),
      }),
    );
    await waitFor(() => {
      expect(result.current.queryParameters).toEqual({
        type: 'service',
        tags: ['a', 'b'],
      });
    });
    // Values that aren't stale keep their identity, so that filter
    // components don't treat them as an update
    expect(result.current.queryParameters.tags).toBe(tags);

    // Changing back doesn't bring the stale value back
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('component', 'Component'),
      }),
    );
    await waitFor(() => {
      expect(result.current.filters.kind?.value).toBe('component');
    });
    expect(result.current.queryParameters).toEqual({
      type: 'service',
      tags: ['a', 'b'],
    });
  });

  it('keeps query param filter values that filters have not applied yet', async () => {
    const catalogApi = catalogApiMock({ entities });
    const query = qs.stringify({ filters: { kind: 'component', tags: ['a'] } });
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({
        catalogApi,
        location: `/catalog?${query}`,
        pagination,
      }),
    });
    await waitFor(() => {
      expect(result.current.filters.kind?.value).toBe('component');
    });

    // A filter component that hasn't loaded its options yet registers an
    // empty filter, which must not hide the value it is about to apply
    act(() => result.current.updateFilters({ tags: undefined }));
    await waitFor(() => {
      expect(result.current.filters).toHaveProperty('tags');
    });
    expect(result.current.queryParameters).toEqual({
      kind: 'component',
      tags: ['a'],
    });

    act(() =>
      result.current.updateFilters({ tags: new EntityTagFilter(['a']) }),
    );
    act(() => result.current.updateFilters({ tags: undefined }));
    await waitFor(() => {
      expect(result.current.queryParameters).toEqual({ kind: 'component' });
    });
  });

  it('makes query param filter values available again after navigation', async () => {
    const catalogApi = catalogApiMock({ entities });
    const { result } = renderHook(
      () => ({ list: useEntityList(), navigate: useNavigate() }),
      {
        wrapper: createWrapper({
          catalogApi,
          location: `/catalog?${qs.stringify({ filters: { text: 'old' } })}`,
          pagination,
        }),
      },
    );
    await waitFor(() => {
      expect(result.current.list.filters.kind?.value).toBe('component');
    });
    act(() =>
      result.current.list.updateFilters({ text: new EntityTextFilter('old') }),
    );
    act(() =>
      result.current.list.updateFilters({
        text: new EntityTextFilter('edited'),
      }),
    );
    await waitFor(() => {
      expect(result.current.list.queryParameters).not.toHaveProperty('text');
    });

    // The text filter still holds the edited value when navigating, for
    // example because the search bar is unmounted
    act(() =>
      result.current.navigate(
        `/catalog?${qs.stringify({ filters: { text: 'new' } })}`,
      ),
    );
    await waitFor(() => {
      expect(result.current.list.queryParameters).toEqual({ text: 'new' });
    });
    act(() =>
      result.current.list.updateFilters({
        kind: new EntityKindFilter('domain', 'Domain'),
      }),
    );
    await waitFor(() => {
      expect(result.current.list.filters.kind?.value).toBe('domain');
    });
    expect(result.current.list.queryParameters).toEqual({ text: 'new' });
  });

  it('resolves query param filter values with large arrays', async () => {
    const catalogApi = catalogApiMock({ entities });
    const largeArray = Array.from({ length: 50 }, (_, i) => `owner-${i}`);
    const query = qs.stringify({
      filters: { kind: 'component', owners: largeArray },
    });
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({
        catalogApi,
        location: `/catalog?${query}`,
        pagination,
      }),
    });

    await waitFor(() => {
      expect(result.current.queryParameters).toBeTruthy();
    });
    expect(result.current.queryParameters).toEqual({
      kind: 'component',
      owners: largeArray,
    });
  });

  it('does not fetch when only frontend filters change', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.entities.length).toBe(2);
      expect(streamEntities).toHaveBeenCalledTimes(1);
    });

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.owned(ownershipEntityRefs),
      }),
    );

    await waitFor(() => {
      expect(result.current.entities.length).toBe(1);
    });
    expect(result.current.totalItems).toBe(1);

    await expect(() =>
      waitFor(() => {
        expect(streamEntities).not.toHaveBeenCalledTimes(1);
      }),
    ).rejects.toThrow();
  });

  it('debounces multiple filter changes', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBeGreaterThan(0);
    });
    expect(result.current.totalItems).toBe(2);
    expect(result.current.backendEntities.length).toBe(2);
    expect(streamEntities).toHaveBeenCalledTimes(1);

    await act(async () => {
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      });
      result.current.updateFilters({ type: new EntityTypeFilter('service') });
    });

    await waitFor(() => {
      expect(streamEntities).toHaveBeenNthCalledWith(2, {
        query: { $all: [{ kind: 'api' }, { 'spec.type': 'service' }] },
        orderFields: [{ field: 'metadata.name', order: 'asc' }],
        totalItems: 'exclude',
      });
    });
  });

  it('does not re-fetch when backend filter params are unchanged', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const deferred = createDeferred<GetEntitiesResponse>();
    streamEntities.mockImplementationOnce(() => streamOf(deferred));

    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('component', 'component'),
      });
    });

    await waitFor(() => {
      expect(streamEntities).toHaveBeenCalledTimes(1);
    });

    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('component', 'Component'),
      });
    });
    act(() => {
      result.current.updateFilters({
        user: EntityUserFilter.all(),
      });
    });

    await act(async () => {
      deferred.resolve({ items: entities });
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
    });

    expect(streamEntities).toHaveBeenCalledTimes(1);
  });

  it('does not rewrite the URL when the serialized filters are unchanged', async () => {
    const catalogApi = catalogApiMock({ entities });
    // Delegate to the real implementation so window.location actually
    // reflects the rewritten URL, which is what the guard compares against.
    const replaceStateSpy = jest.fn(
      (...args: Parameters<History['replaceState']>) =>
        origReplaceState.apply(window.history, args),
    );
    window.history.replaceState = replaceStateSpy;

    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    // Applying the user filter changes the URL, so the URL is rewritten once.
    act(() => {
      result.current.updateFilters({ user: EntityUserFilter.all() });
    });

    await waitFor(() => {
      expect(replaceStateSpy).toHaveBeenCalled();
    });
    const callsAfterChange = replaceStateSpy.mock.calls.length;

    // Re-applying an equivalent filter produces a fresh requestedFilters
    // object that serializes to the same URL (mirrors the UserListPicker
    // `?filters[user]=all` churn). The URL must not be rewritten again,
    // since repeated replaceState calls crash Safari with a SecurityError.
    act(() => {
      result.current.updateFilters({ user: EntityUserFilter.all() });
    });

    await expect(
      waitFor(() => {
        expect(replaceStateSpy.mock.calls.length).toBeGreaterThan(
          callsAfterChange,
        );
      }),
    ).rejects.toThrow();
  });

  it('returns an error on catalogApi failure', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBeGreaterThan(0);
    });
    expect(result.current.backendEntities.length).toBe(2);

    expect(result.current.totalItems).toBe(2);

    streamEntities.mockImplementationOnce(() =>
      streamOf(Promise.reject('error')),
    );
    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      });
    });
    await waitFor(() => {
      expect(result.current.error).toBeDefined();
    });
  });

  it('returns an empty pageInfo', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });
    await waitFor(() => {
      expect(streamEntities).toHaveBeenCalled();
    });

    expect(result.current.pageInfo).toBeUndefined();
  });

  it('should omit owners filter when kind is "user"', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('user', 'User'),
        owners: new EntityOwnerFilter(['user:default/guest']),
      });
    });

    await waitFor(() => {
      expect(streamEntities).toHaveBeenCalled();
    });

    expect(streamEntities).toHaveBeenCalledWith({
      query: { kind: 'user' },
      orderFields: [{ field: 'metadata.name', order: 'asc' }],
      totalItems: 'exclude',
    });
  });

  it('should omit owners filter when kind is "group"', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('group', 'Group'),
        owners: new EntityOwnerFilter(['group:default/team-a']),
      });
    });

    await waitFor(() => {
      expect(streamEntities).toHaveBeenCalled();
    });

    expect(streamEntities).toHaveBeenCalledWith({
      query: { kind: 'group' },
      orderFields: [{ field: 'metadata.name', order: 'asc' }],
      totalItems: 'exclude',
    });
  });

  it('re-fetches when refresh is called', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
    });
    expect(streamEntities).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.refresh?.();
    });

    await waitFor(() => {
      expect(streamEntities).toHaveBeenCalledTimes(2);
    });
  });

  it('uses the last applied filter even if an earlier request finishes later', async () => {
    const catalogApi = catalogApiMock({ entities });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    const firstResult = createDeferred<GetEntitiesResponse>();
    const secondResult = createDeferred<GetEntitiesResponse>();

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBeGreaterThan(0);
    });
    expect(result.current.totalItems).toBe(2);
    expect(result.current.backendEntities.length).toBe(2);
    expect(streamEntities).toHaveBeenCalledTimes(1);

    streamEntities.mockImplementationOnce(() => streamOf(firstResult));

    await act(async () => {
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      });
    });

    await waitFor(() => {
      expect(streamEntities).toHaveBeenNthCalledWith(2, {
        query: { kind: 'api' },
        orderFields: [{ field: 'metadata.name', order: 'asc' }],
        totalItems: 'exclude',
      });
    });

    streamEntities.mockImplementationOnce(() => streamOf(secondResult));

    await act(async () => {
      result.current.updateFilters({
        kind: new EntityKindFilter('system', 'System'),
      });
    });

    await waitFor(() => {
      expect(streamEntities).toHaveBeenNthCalledWith(3, {
        query: { kind: 'system' },
        orderFields: [{ field: 'metadata.name', order: 'asc' }],
        totalItems: 'exclude',
      });
    });

    await act(async () => {
      secondResult.resolve({
        items: [],
      });
      firstResult.resolve({
        items: entities,
      });
    });

    expect(result.current.filters.kind!.value).toBe('system');
    expect(result.current.backendEntities.length).toBe(0);
  });
});

describe('<EntityListProvider pagination />', () => {
  const origReplaceState = window.history.replaceState;
  const pagination = true;
  const limit = 20;
  const orderFields = [{ field: 'metadata.name', order: 'asc' }];

  beforeEach(() => {
    window.history.replaceState = jest.fn();
  });
  afterEach(() => {
    window.history.replaceState = origReplaceState;
  });

  it('sends search text to the backend', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
      initialProps: {
        userFilter: 'all',
      },
    });

    act(() =>
      result.current.updateFilters({
        text: new EntityTextFilter('2'),
      }),
    );

    await waitFor(() => {
      expect(streamEntities).not.toHaveBeenCalledTimes(1);
      expect(result.current.entities.length).toBe(1);
      expect(queryEntities).toHaveBeenCalledWith({
        query: { kind: 'component' },
        limit,
        orderFields,
        totalItems: 'exclude',
        fullTextFilter: {
          term: '2',
          fields: [
            'metadata.name',
            'metadata.title',
            'spec.profile.displayName',
            'spec.target',
            'spec.targets',
          ],
        },
      });
    });
  });

  it('should send backend filters', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
    });

    expect(result.current.entities.length).toBe(2);
    expect(queryEntities).toHaveBeenCalledWith({
      query: { kind: 'component' },
      limit,
      orderFields,
      totalItems: 'exclude',
    });
  });

  it('resolves frontend filters', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
      initialProps: {
        userFilter: 'all',
      },
    });

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.owned(ownershipEntityRefs),
      }),
    );

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(1);
      expect(result.current.entities.length).toBe(1);
    });
    expect(queryEntities).toHaveBeenCalledWith(
      expect.objectContaining({
        query: {
          $all: [
            { kind: 'component' },
            {
              relations: {
                $contains: {
                  type: 'ownedBy',
                  targetRef: ownershipEntityRefs[0],
                },
              },
            },
          ],
        },
        totalItems: 'exclude',
      }),
    );
  });

  it('applies frontend-only filters without refetching', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
      expect(result.current.filters.kind?.value).toBe('component');
    });

    // Record the number of list calls (totalItems: 'exclude') after init
    const listCallsAfterInit = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.totalItems === 'exclude',
    ).length;

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.all(),
      }),
    );

    await waitFor(() => {
      expect(result.current.filters.user?.value).toBe('all');
      expect(result.current.entities.length).toBe(2);
    });
    // EntityUserFilter.all() doesn't change the backend filter, so no
    // additional list call should fire.
    const listCallsAfterUpdate = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.totalItems === 'exclude',
    ).length;
    expect(listCallsAfterUpdate).toBe(listCallsAfterInit);
  });

  it('resolves query param filter values', async () => {
    const catalogApi = catalogApiMock({ entities });
    const query = qs.stringify({
      filters: { kind: 'component', type: 'service' },
    });
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({
        catalogApi,
        location: `/catalog?${query}`,
        pagination,
      }),
    });

    await waitFor(() => {
      expect(result.current.queryParameters).toBeTruthy();
    });
    expect(result.current.queryParameters).toEqual({
      kind: 'component',
      type: 'service',
    });
  });

  it('fetch when frontend filters change', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.entities.length).toBe(2);
    });

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.owned(ownershipEntityRefs),
      }),
    );

    await waitFor(() => {
      expect(result.current.entities.length).toBe(1);
    });

    // Verify the list call with the owned filter was made
    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({
          query: {
            $all: [
              { kind: 'component' },
              {
                relations: {
                  $contains: {
                    type: 'ownedBy',
                    targetRef: ownershipEntityRefs[0],
                  },
                },
              },
            ],
          },
          totalItems: 'exclude',
        }),
      );
    });
  });

  it('debounces multiple filter changes', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBeGreaterThan(0);
    });
    expect(result.current.backendEntities.length).toBe(2);

    await act(async () => {
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      });
      result.current.updateFilters({ type: new EntityTypeFilter('service') });
    });

    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith({
        query: { $all: [{ kind: 'api' }, { 'spec.type': 'service' }] },
        limit,
        orderFields,
        totalItems: 'exclude',
      });
    });
  });

  it('fetches count separately and does not re-count on cursor navigation', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination: { limit: 1 } }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(1);
    });

    // The count query uses limit: 0 (without totalItems: 'exclude')
    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 0 }),
      );
    });

    const countCallsBefore = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.limit === 0,
    ).length;

    // Navigate to next page via cursor — should NOT re-run the count
    act(() => {
      result.current.pageInfo?.next?.();
    });

    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({
          cursor: expect.any(String),
          totalItems: 'exclude',
        }),
      );
    });

    const countCallsAfter = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.limit === 0,
    ).length;

    expect(countCallsAfter).toBe(countCallsBefore);
  });

  it('does not re-count when the backend filter is unchanged', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.totalItems).toBe(2);
    });
    const countCalls = () =>
      queryEntities.mock.calls.filter((c: any) => c[0]?.limit === 0).length;
    const countCallsBefore = countCalls();

    // Re-applying equal filters, as starring an entity does, leaves the
    // backend filter unchanged.
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('component', 'Component'),
      }),
    );
    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.all(),
      }),
    );
    // Wait past the debounce.
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));

    expect(countCalls()).toBe(countCallsBefore);
    expect(result.current.totalItems).toBe(2);
    expect(result.current.totalItemsLoading).toBe(false);
  });

  it('keeps the filter of a newer count when an older count fails', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntitiesImpl = catalogApi.queryEntities.bind(catalogApi);
    let rejectSlowCount: (error: Error) => void = () => {};
    const queryEntities = jest
      .spyOn(catalogApi, 'queryEntities')
      .mockImplementation(async (request?: any) => {
        if (request?.limit === 0 && request?.query?.kind === 'api') {
          return new Promise((_resolve, reject) => {
            rejectSlowCount = reject;
          });
        }
        return queryEntitiesImpl(request);
      });
    const countCalls = () =>
      queryEntities.mock.calls.filter((c: any) => c[0]?.limit === 0).length;
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.totalItems).toBe(2);
    });

    // A count that stays pending
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      }),
    );
    await waitFor(() => {
      expect(result.current.totalItemsLoading).toBe(true);
    });

    // A newer count, for another filter, that succeeds
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('component', 'Component'),
      }),
    );
    await waitFor(() => {
      expect(result.current.totalItems).toBe(2);
      expect(result.current.totalItemsLoading).toBe(false);
    });

    // The older count fails after the newer one
    await act(async () => {
      rejectSlowCount(new Error('count failed'));
    });
    const countCallsBefore = countCalls();

    // An update that leaves the backend filter unchanged
    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.all(),
      }),
    );
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));

    expect(countCalls()).toBe(countCallsBefore);
  });

  it('re-fetches list and count when refresh is called', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
    });

    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 0 }),
      );
    });

    const listCallsBefore = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.totalItems === 'exclude',
    ).length;
    const countCallsBefore = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.limit === 0,
    ).length;

    act(() => {
      result.current.refresh?.();
    });

    await waitFor(() => {
      const listCallsAfter = queryEntities.mock.calls.filter(
        (c: any) => c[0]?.totalItems === 'exclude',
      ).length;
      const countCallsAfter = queryEntities.mock.calls.filter(
        (c: any) => c[0]?.limit === 0,
      ).length;
      expect(listCallsAfter).toBe(listCallsBefore + 1);
      expect(countCallsAfter).toBe(countCallsBefore + 1);
    });
  });

  it('returns an error on catalogApi failure', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBeGreaterThan(0);
    });
    expect(result.current.backendEntities.length).toBe(2);

    // The count effect fires first (consuming one rejection), then the
    // list call fires. Both must reject for the error to surface.
    queryEntities.mockRejectedValueOnce('error');
    queryEntities.mockRejectedValueOnce('error');
    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      });
    });
    await waitFor(() => {
      expect(result.current.error).toBeDefined();
    });
  });

  describe('pageInfo', () => {
    it('returns an empty pageInfo', async () => {
      const catalogApi = catalogApiMock({ entities });
      const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
      const { result } = renderHook(() => useEntityList(), {
        wrapper: createWrapper({ catalogApi, pagination }),
      });
      await waitFor(() => {
        expect(queryEntities).toHaveBeenCalled();
      });

      expect(result.current.pageInfo).toStrictEqual({
        prev: undefined,
        next: undefined,
      });
    });

    it('returns pageInfo with next function and properly fetch next batch', async () => {
      const catalogApi = catalogApiMock({ entities });
      const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
      const { result } = renderHook(() => useEntityList(), {
        wrapper: createWrapper({ catalogApi, pagination: { limit: 1 } }),
      });

      await waitFor(() => {
        expect(result.current.pageInfo!.next).toBeDefined();
      });
      expect(result.current.pageInfo!.prev).toBeUndefined();
      expect(result.current.entities.map(e => e.metadata.name)).toEqual([
        'component-1',
      ]);

      act(() => {
        result.current.pageInfo!.next!();
      });

      await waitFor(() => {
        expect(result.current.entities.map(e => e.metadata.name)).toEqual([
          'component-2',
        ]);
      });
      expect(queryEntities).toHaveBeenCalledWith({
        cursor: expect.any(String),
        limit: 1,
        totalItems: 'exclude',
      });
      expect(result.current.pageInfo!.next).toBeUndefined();
    });

    it('returns pageInfo with prev function and properly fetch prev batch', async () => {
      const catalogApi = catalogApiMock({ entities });
      const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
      const { result } = renderHook(() => useEntityList(), {
        wrapper: createWrapper({ catalogApi, pagination: { limit: 1 } }),
      });

      await waitFor(() => {
        expect(result.current.pageInfo!.next).toBeDefined();
      });
      act(() => {
        result.current.pageInfo!.next!();
      });

      await waitFor(() => {
        expect(result.current.pageInfo!.prev).toBeDefined();
      });
      queryEntities.mockClear();

      act(() => {
        result.current.pageInfo!.prev!();
      });

      await waitFor(() => {
        expect(result.current.entities.map(e => e.metadata.name)).toEqual([
          'component-1',
        ]);
      });
      expect(queryEntities).toHaveBeenCalledWith({
        cursor: expect.any(String),
        limit: 1,
        totalItems: 'exclude',
      });
    });

    it('should omit owners filter when kind is "user"', async () => {
      const catalogApi = catalogApiMock({ entities });
      const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
      const { result } = renderHook(() => useEntityList(), {
        wrapper: createWrapper({ catalogApi, pagination }),
      });

      act(() => {
        result.current.updateFilters({
          kind: new EntityKindFilter('user', 'User'),
          owners: new EntityOwnerFilter(['user:default/guest']),
        });
      });

      await waitFor(() => {
        expect(queryEntities).toHaveBeenCalled();
      });

      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({
          query: { kind: 'user' },
        }),
      );
    });

    it('should omit owners filter when kind is "group"', async () => {
      const catalogApi = catalogApiMock({ entities });
      const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
      const { result } = renderHook(() => useEntityList(), {
        wrapper: createWrapper({ catalogApi, pagination }),
      });

      act(() => {
        result.current.updateFilters({
          kind: new EntityKindFilter('group', 'Group'),
          owners: new EntityOwnerFilter(['group:default/team-a']),
        });
      });

      await waitFor(() => {
        expect(queryEntities).toHaveBeenCalled();
      });

      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({
          query: { kind: 'group' },
        }),
      );
    });
  });
});

describe(`<EntityListProvider pagination={{ mode: 'offset' }} />`, () => {
  const origReplaceState = window.history.replaceState;
  const pagination: EntityListPagination = { mode: 'offset' };
  const limit = 20;
  const orderFields = [{ field: 'metadata.name', order: 'asc' }];

  beforeEach(() => {
    window.history.replaceState = jest.fn();
  });
  afterEach(() => {
    window.history.replaceState = origReplaceState;
  });

  it('sends search text to the backend', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
      initialProps: {
        userFilter: 'all',
      },
    });

    act(() =>
      result.current.updateFilters({
        text: new EntityTextFilter('2'),
      }),
    );

    await waitFor(() => {
      expect(streamEntities).not.toHaveBeenCalledTimes(1);
      expect(result.current.entities.length).toBe(1);
      expect(queryEntities).toHaveBeenCalledWith({
        query: { kind: 'component' },
        limit,
        offset: 0,
        orderFields,
        totalItems: 'exclude',
        fullTextFilter: {
          term: '2',
          fields: [
            'metadata.name',
            'metadata.title',
            'spec.profile.displayName',
            'spec.target',
            'spec.targets',
          ],
        },
      });
    });
  });

  it('should send backend filters', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
    });

    expect(result.current.entities.length).toBe(2);
    expect(queryEntities).toHaveBeenCalledWith({
      query: { kind: 'component' },
      limit,
      offset: 0,
      orderFields,
      totalItems: 'exclude',
    });
  });

  it('resolves frontend filters', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
      initialProps: {
        userFilter: 'all',
      },
    });

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.owned(ownershipEntityRefs),
      }),
    );

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(1);
      expect(result.current.entities.length).toBe(1);
    });
    expect(queryEntities).toHaveBeenCalledWith(
      expect.objectContaining({
        query: {
          $all: [
            { kind: 'component' },
            {
              relations: {
                $contains: {
                  type: 'ownedBy',
                  targetRef: ownershipEntityRefs[0],
                },
              },
            },
          ],
        },
        totalItems: 'exclude',
      }),
    );
  });

  it('applies frontend-only filters without refetching', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBe(2);
      expect(result.current.filters.kind?.value).toBe('component');
    });

    // Record the number of list calls (totalItems: 'exclude') after init
    const listCallsAfterInit = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.totalItems === 'exclude',
    ).length;

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.all(),
      }),
    );

    await waitFor(() => {
      expect(result.current.filters.user?.value).toBe('all');
      expect(result.current.entities.length).toBe(2);
    });
    // EntityUserFilter.all() doesn't change the backend filter, so no
    // additional list call should fire.
    const listCallsAfterUpdate = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.totalItems === 'exclude',
    ).length;
    expect(listCallsAfterUpdate).toBe(listCallsAfterInit);
  });

  it('resolves query param filter values', async () => {
    const catalogApi = catalogApiMock({ entities });
    const query = qs.stringify({
      filters: { kind: 'component', type: 'service' },
    });
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({
        catalogApi,
        location: `/catalog?${query}`,
        pagination,
      }),
    });

    await waitFor(() => {
      expect(result.current.queryParameters).toBeTruthy();
    });
    expect(result.current.queryParameters).toEqual({
      kind: 'component',
      type: 'service',
    });
  });

  it('fetch when frontend filters change', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.entities.length).toBe(2);
    });

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.owned(ownershipEntityRefs),
      }),
    );

    await waitFor(() => {
      expect(result.current.entities.length).toBe(1);
    });

    // Verify the list call with the owned filter was made
    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({
          query: {
            $all: [
              { kind: 'component' },
              {
                relations: {
                  $contains: {
                    type: 'ownedBy',
                    targetRef: ownershipEntityRefs[0],
                  },
                },
              },
            ],
          },
          totalItems: 'exclude',
        }),
      );
    });

    // Record list call count before setting the same filter again
    const listCallsBefore = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.totalItems === 'exclude',
    ).length;

    act(() =>
      result.current.updateFilters({
        user: EntityUserFilter.owned(ownershipEntityRefs),
      }),
    );

    // Wait for any pending effects to settle
    await waitFor(() => {
      expect(result.current.entities.length).toBe(1);
    });

    // Setting the same filter again should not trigger additional list calls
    const listCallsAfter = queryEntities.mock.calls.filter(
      (c: any) => c[0]?.totalItems === 'exclude',
    ).length;
    expect(listCallsAfter).toBe(listCallsBefore);
  });

  it('fetch when limit change', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.entities.length).toBe(2);
    });

    act(() => result.current.setLimit(50));

    // setLimit does not change requestedFilters, so no extra count call.
    // Only the debounced list call fires.
    await waitFor(() => {
      expect(result.current.limit).toEqual(50);
      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 50,
          totalItems: 'exclude',
        }),
      );
    });
  });

  it('debounces multiple filter changes', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBeGreaterThan(0);
    });
    expect(result.current.backendEntities.length).toBe(2);

    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      });
      result.current.updateFilters({ type: new EntityTypeFilter('service') });
    });

    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith({
        query: { $all: [{ kind: 'api' }, { 'spec.type': 'service' }] },
        limit,
        offset: 0,
        orderFields,
        totalItems: 'exclude',
      });
    });
  });

  it('debounces multiple offset changes', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBeGreaterThan(0);
    });
    expect(result.current.backendEntities.length).toBe(2);

    act(() => {
      result.current.setOffset!(5);
      result.current.setOffset!(10);
    });

    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith({
        query: { kind: 'component' },
        limit,
        offset: 10,
        orderFields,
        totalItems: 'exclude',
      });
      expect(result.current.offset).toEqual(10);
    });
  });

  it('returns an error on catalogApi failure', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    await waitFor(() => {
      expect(result.current.backendEntities.length).toBeGreaterThan(0);
    });
    expect(result.current.backendEntities.length).toBe(2);

    // The count effect fires first (consuming one rejection), then the
    // list call fires. Both must reject for the error to surface.
    queryEntities.mockRejectedValueOnce('error');
    queryEntities.mockRejectedValueOnce('error');
    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      });
    });
    await waitFor(() => {
      expect(result.current.error).toBeDefined();
    });
  });

  it('should omit owners filter when kind is "user"', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('user', 'User'),
        owners: new EntityOwnerFilter(['user:default/guest']),
      });
    });

    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalled();
    });

    expect(queryEntities).toHaveBeenCalledWith(
      expect.objectContaining({
        query: { kind: 'user' },
      }),
    );
  });

  it('should omit owners filter when kind is "group"', async () => {
    const catalogApi = catalogApiMock({ entities });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');
    const { result } = renderHook(() => useEntityList(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });

    act(() => {
      result.current.updateFilters({
        kind: new EntityKindFilter('group', 'Group'),
        owners: new EntityOwnerFilter(['group:default/team-a']),
      });
    });

    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalled();
    });

    expect(queryEntities).toHaveBeenCalledWith(
      expect.objectContaining({
        query: { kind: 'group' },
      }),
    );
  });
});

describe('versioned context', () => {
  it('should work explicitly with new versioned contexts', () => {
    const catalogApi = catalogApiMock();
    const value: EntityListContextProps<any> = {
      filters: {},
      entities: [],
      backendEntities: [],
      updateFilters: jest.fn(),
      queryParameters: {},
      loading: true,
      totalItemsLoading: false,
      limit: 277,
      setLimit: jest.fn(),
      setOffset: jest.fn(),
      paginationMode: 'none',
      refresh: jest.fn(),
    };

    const { result } = renderHook(() => useEntityList(), {
      wrapper: ({ children }) => {
        const InitialFiltersWrapper = (f: PropsWithChildren<{}>) => {
          const { updateFilters } = useEntityList();
          useMountEffect(() => {
            updateFilters({
              kind: new EntityKindFilter('component', 'Component'),
            });
          });
          return <>{f.children}</>;
        };

        return (
          <MemoryRouter initialEntries={['/catalog']}>
            <TestApiProvider
              apis={[
                [configApiRef, mockApis.config()],
                [catalogApiRef, catalogApi],
                [identityApiRef, mockIdentityApi],
                [storageApiRef, mockApis.storage()],
                [starredEntitiesApiRef, new MockStarredEntitiesApi()],
                [alertApiRef, { post: jest.fn() }],
                [translationApiRef, mockApis.translation()],
                [errorApiRef, { error$: jest.fn(), post: jest.fn() }],
              ]}
            >
              <NewEntityListContext.Provider
                value={createVersionedValueMap({ 1: value })}
              >
                <InitialFiltersWrapper>{children}</InitialFiltersWrapper>
              </NewEntityListContext.Provider>
            </TestApiProvider>
          </MemoryRouter>
        );
      },
    });

    expect(result.current.limit).toBe(277);
  });
});

describe('<EntityListProvider /> with predicate queries', () => {
  type Filters = DefaultEntityFilters & { notExperimental?: EntityFilter };
  const notExperimental: EntityFilter = {
    getCatalogQuery: () => ({ $not: { 'spec.lifecycle': 'experimental' } }),
  };
  const origReplaceState = window.history.replaceState;

  beforeEach(() => {
    window.history.replaceState = jest.fn();
  });
  afterEach(() => {
    window.history.replaceState = origReplaceState;
  });

  it('stops streaming once a newer request supersedes it', async () => {
    const productionComponent: Entity = {
      apiVersion: '1',
      kind: 'Component',
      metadata: { name: 'production-component' },
      spec: { lifecycle: 'production' },
    };
    const experimentalComponent: Entity = {
      apiVersion: '1',
      kind: 'Component',
      metadata: { name: 'experimental-component' },
      spec: { lifecycle: 'experimental' },
    };
    const catalogApi = catalogApiMock({
      entities: [productionComponent, experimentalComponent],
    });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');

    const gate = createDeferred<void>();
    let pulled = 0;
    streamEntities.mockImplementationOnce(async function* stream() {
      pulled += 1;
      yield [productionComponent];
      await gate;
      pulled += 1;
      yield [experimentalComponent];
      pulled += 1;
      yield [experimentalComponent];
    });

    const { result } = renderHook(() => useEntityList<Filters>(), {
      wrapper: createWrapper({ catalogApi, pagination: false }),
    });

    await waitFor(() => expect(pulled).toBe(1));
    act(() => result.current.updateFilters({ notExperimental }));
    await waitFor(() => {
      expect(streamEntities).toHaveBeenCalledTimes(2);
    });
    gate.resolve();

    await waitFor(() => {
      expect(result.current.backendEntities.map(e => e.metadata.name)).toEqual([
        'production-component',
      ]);
    });
    expect(pulled).toBe(2);
  });

  it('combines predicates with other filters when not paginating', async () => {
    const catalogApi = catalogApiMock({
      entities: [
        {
          apiVersion: '1',
          kind: 'Component',
          metadata: { name: 'production-component' },
          spec: { lifecycle: 'production' },
        },
        {
          apiVersion: '1',
          kind: 'Component',
          metadata: { name: 'experimental-component' },
          spec: { lifecycle: 'experimental' },
        },
      ],
    });
    const streamEntities = jest.spyOn(catalogApi, 'streamEntities');

    const { result } = renderHook(() => useEntityList<Filters>(), {
      wrapper: createWrapper({ catalogApi, pagination: false }),
    });

    act(() => result.current.updateFilters({ notExperimental }));

    await waitFor(() => {
      expect(streamEntities).toHaveBeenLastCalledWith({
        query: {
          $all: [
            { kind: 'component' },
            { $not: { 'spec.lifecycle': 'experimental' } },
          ],
        },
        orderFields: [{ field: 'metadata.name', order: 'asc' }],
        totalItems: 'exclude',
      });
    });
    await waitFor(() => {
      expect(result.current.backendEntities.map(e => e.metadata.name)).toEqual([
        'production-component',
      ]);
    });
  });

  it('sends the query in offset mode, including for the count', async () => {
    const catalogApi = catalogApiMock({
      entities: [
        {
          apiVersion: '1',
          kind: 'Component',
          metadata: { name: 'production-component' },
          spec: { lifecycle: 'production' },
        },
        {
          apiVersion: '1',
          kind: 'Component',
          metadata: { name: 'experimental-component' },
          spec: { lifecycle: 'experimental' },
        },
      ],
    });
    const queryEntities = jest.spyOn(catalogApi, 'queryEntities');

    const { result } = renderHook(() => useEntityList<Filters>(), {
      wrapper: createWrapper({ catalogApi, pagination: { mode: 'offset' } }),
    });

    act(() => result.current.updateFilters({ notExperimental }));

    const query = {
      $all: [
        { kind: 'component' },
        { $not: { 'spec.lifecycle': 'experimental' } },
      ],
    };
    await waitFor(() => {
      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({
          query,
          totalItems: 'exclude',
        }),
      );
      expect(queryEntities).toHaveBeenCalledWith(
        expect.objectContaining({
          query,
          limit: 0,
        }),
      );
    });
    await waitFor(() => {
      expect(result.current.entities.map(e => e.metadata.name)).toEqual([
        'production-component',
      ]);
    });
  });
});

describe('<EntityListProvider /> total count', () => {
  type Filters = DefaultEntityFilters & { annotated?: EntityFilter };
  const annotated: EntityFilter = {
    getCatalogFilters: () => ({
      'metadata.annotations.a': CATALOG_FILTER_EXISTS,
    }),
  };
  const origReplaceState = window.history.replaceState;

  beforeEach(() => {
    window.history.replaceState = jest.fn();
  });
  afterEach(() => {
    window.history.replaceState = origReplaceState;
  });

  // Count requests are held until the test settles them explicitly, while
  // list requests are served by the regular mock.
  function setup(pagination: EntityListPagination = true) {
    const catalogApi = catalogApiMock({ entities });
    const queryEntitiesImpl = catalogApi.queryEntities.bind(catalogApi);
    const counts: Array<{
      request: any;
      resolve: (totalItems: number) => void;
      reject: (error: Error) => void;
    }> = [];
    const queryEntities = jest
      .spyOn(catalogApi, 'queryEntities')
      .mockImplementation(async (request?: any) => {
        if (request?.limit === 0) {
          return new Promise((resolve, reject) => {
            counts.push({
              request,
              resolve: totalItems =>
                resolve({ items: [], totalItems, pageInfo: {} }),
              reject,
            });
          });
        }
        return queryEntitiesImpl(request);
      });
    const rendered = renderHook(() => useEntityList<Filters>(), {
      wrapper: createWrapper({ catalogApi, pagination }),
    });
    const settle = () =>
      act(() => new Promise(resolve => setTimeout(resolve, 50)));
    const listCalls = () =>
      queryEntities.mock.calls.filter(c => (c[0] as any)?.limit !== 0).length;
    return { ...rendered, counts, settle, listCalls };
  }

  it('counts only when the count query changes', async () => {
    const { result, counts, settle, listCalls } = setup();

    await waitFor(() => expect(counts).toHaveLength(1));
    await act(async () => counts[0].resolve(2));
    expect(result.current.totalItems).toBe(2);
    expect(result.current.totalItemsLoading).toBe(false);

    // Equal filters and frontend-only filters, as when starring an entity
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('component', 'Component'),
      }),
    );
    act(() => result.current.updateFilters({ user: EntityUserFilter.all() }));
    await settle();
    expect(counts).toHaveLength(1);
    expect(result.current.totalItems).toBe(2);
    expect(result.current.totalItemsLoading).toBe(false);

    // Sorting re-fetches the list but can't change the count
    const listCallsBefore = listCalls();
    act(() =>
      result.current.updateFilters({
        order: new EntityOrderFilter([['metadata.title', 'desc']]),
      }),
    );
    await waitFor(() => expect(listCalls()).toBe(listCallsBefore + 1));
    await settle();
    expect(counts).toHaveLength(1);
    expect(result.current.totalItems).toBe(2);

    // Search text changes the count, and the count is sent without sorting
    act(() =>
      result.current.updateFilters({ text: new EntityTextFilter('x') }),
    );
    await waitFor(() => expect(counts).toHaveLength(2));
    expect(counts[1].request).toEqual({
      query: { kind: 'component' },
      fullTextFilter: { term: 'x', fields: expect.any(Array) },
      limit: 0,
    });
    expect(result.current.totalItemsLoading).toBe(true);
    await act(async () => counts[1].resolve(1));
    expect(result.current.totalItems).toBe(1);

    // Filters that only differ in symbol values are told apart
    act(() => result.current.updateFilters({ annotated }));
    await waitFor(() => expect(counts).toHaveLength(3));
    expect(counts[2].request.filter).toEqual({
      'metadata.annotations.a': CATALOG_FILTER_EXISTS,
    });

    // Owners are ignored for user kinds, so changing them doesn't count
    act(() =>
      result.current.updateFilters({
        annotated: undefined,
        kind: new EntityKindFilter('user', 'User'),
      }),
    );
    await waitFor(() => expect(counts).toHaveLength(4));
    act(() =>
      result.current.updateFilters({
        owners: new EntityOwnerFilter(['group:default/a']),
      }),
    );
    await settle();
    expect(counts).toHaveLength(4);

    // Rapid changes that end where they started are debounced away
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      }),
    );
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('user', 'User'),
      }),
    );
    await settle();
    expect(counts).toHaveLength(4);
  });

  it('only applies the result of the latest count', async () => {
    const { result, counts, settle } = setup();

    await waitFor(() => expect(counts).toHaveLength(1));
    await act(async () => counts[0].resolve(2));

    // A slow count for one filter, superseded by a count for another
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      }),
    );
    await waitFor(() => expect(counts).toHaveLength(2));
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('system', 'System'),
      }),
    );
    await waitFor(() => expect(counts).toHaveLength(3));
    await act(async () => counts[2].resolve(3));
    expect(result.current.totalItems).toBe(3);

    // The slow count finishing late, whether it succeeds or fails, is ignored
    await act(async () => counts[1].resolve(99));
    expect(result.current.totalItems).toBe(3);
    expect(result.current.totalItemsLoading).toBe(false);

    // Going back to a filter whose count was superseded counts it again
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      }),
    );
    await waitFor(() => expect(counts).toHaveLength(4));
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('system', 'System'),
      }),
    );
    await waitFor(() => expect(counts).toHaveLength(5));
    await act(async () => counts[3].reject(new Error('late failure')));
    await act(async () => counts[4].resolve(4));
    expect(result.current.totalItems).toBe(4);

    // Neither late result unsettles the cached count query
    act(() => result.current.updateFilters({ user: EntityUserFilter.all() }));
    await settle();
    expect(counts).toHaveLength(5);
    expect(result.current.totalItems).toBe(4);
  });

  it('recovers from a failed count on refresh or a filter change', async () => {
    const { result, counts, settle } = setup();

    await waitFor(() => expect(counts).toHaveLength(1));
    await act(async () => counts[0].reject(new Error('count failed')));
    expect(result.current.totalItems).toBeUndefined();
    expect(result.current.totalItemsLoading).toBe(false);
    expect(result.current.error).toBeUndefined();

    // Unrelated updates don't retry it
    act(() => result.current.updateFilters({ user: EntityUserFilter.all() }));
    await settle();
    expect(counts).toHaveLength(1);

    // A refresh retries the same query
    act(() => result.current.refresh?.());
    await waitFor(() => expect(counts).toHaveLength(2));
    expect(counts[1].request).toEqual(counts[0].request);
    await act(async () => counts[1].resolve(2));
    expect(result.current.totalItems).toBe(2);

    // A refresh also re-counts after a success
    act(() => result.current.refresh?.());
    await waitFor(() => expect(counts).toHaveLength(3));
    await act(async () => counts[2].reject(new Error('count failed')));
    expect(result.current.totalItems).toBeUndefined();

    // So does a filter change
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      }),
    );
    await waitFor(() => expect(counts).toHaveLength(4));
    await act(async () => counts[3].resolve(5));
    expect(result.current.totalItems).toBe(5);
  });

  it('counts once when a refresh and a filter change coincide', async () => {
    const { result, counts, settle } = setup();

    await waitFor(() => expect(counts).toHaveLength(1));
    await act(async () => counts[0].resolve(2));

    act(() => {
      result.current.refresh?.();
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      });
    });
    await settle();
    expect(counts.map(c => c.request.query)).toEqual([
      { kind: 'component' },
      { kind: 'api' },
    ]);
  });

  it('does not count when navigating pages in offset mode', async () => {
    const { result, counts, settle, listCalls } = setup({ mode: 'offset' });

    await waitFor(() => expect(counts).toHaveLength(1));
    await act(async () => counts[0].resolve(2));

    const listCallsBefore = listCalls();
    act(() => result.current.setOffset?.(1));
    act(() => result.current.setLimit(1));
    await waitFor(() => expect(listCalls()).toBe(listCallsBefore + 1));
    await settle();
    expect(counts).toHaveLength(1);
    expect(result.current.totalItems).toBe(2);
  });

  it('never runs a count query without pagination', async () => {
    const { result, counts, settle } = setup(false);

    await waitFor(() => expect(result.current.backendEntities).toHaveLength(2));
    act(() =>
      result.current.updateFilters({
        kind: new EntityKindFilter('api', 'API'),
      }),
    );
    act(() => result.current.refresh?.());
    await settle();
    expect(counts).toHaveLength(0);
    // Without pagination, the total is the number of loaded entities
    expect(result.current.totalItems).toBe(0);
    expect(result.current.totalItemsLoading).toBe(false);
  });
});
