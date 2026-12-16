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

import { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';
import { Entity } from '@backstage/catalog-model';
import { TestApiProvider } from '@backstage/test-utils';
import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { catalogApiRef } from '../../api';
import { catalogApiMock } from '../../testUtils';
import { useEntitySelectionOptions } from './useEntitySelectionOptions';

function user(name: string, title?: string): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'User',
    metadata: { name, ...(title && { title }) },
  };
}

const names = (entities: Entity[]) => entities.map(e => e.metadata.name);

describe('useEntitySelectionOptions', () => {
  it('searches, pages, and ignores outdated responses', async () => {
    const catalogApi = catalogApiMock({
      entities: [
        user('alice'),
        user('bob', 'Robert'),
        user('carol'),
        { ...user('team-a'), kind: 'Group' },
      ],
    });
    const query = jest.spyOn(catalogApi, 'queryEntities');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
        {children}
      </TestApiProvider>
    );

    const { result, rerender } = renderHook(
      (props: { searchText: string; enabled: boolean }) =>
        useEntitySelectionOptions({
          filter: { kind: 'User' },
          pageSize: 2,
          ...props,
        }),
      { wrapper, initialProps: { searchText: '', enabled: false } },
    );

    // Nothing is loaded until enabled
    expect(result.current).toEqual({
      entities: [],
      loadingState: 'idle',
      hasMore: false,
    });
    expect(query).not.toHaveBeenCalled();

    // The first page, in name order and limited to the filter
    rerender({ searchText: '', enabled: true });
    await waitFor(() =>
      expect(names(result.current.entities)).toEqual(['alice', 'bob']),
    );
    expect(result.current.loadMore).toBeDefined();

    // Later pages are appended, until there are no more
    act(() => result.current.loadMore!());
    await waitFor(() =>
      expect(names(result.current.entities)).toEqual(['alice', 'bob', 'carol']),
    );
    expect(result.current.loadMore).toBeUndefined();

    // Titles are searched too, and the search starts over from the first page
    rerender({ searchText: 'robert', enabled: true });
    await waitFor(() =>
      expect(names(result.current.entities)).toEqual(['bob']),
    );

    // A slow response to a replaced search is dropped
    let releaseSlow: () => void = () => {};
    query.mockImplementationOnce(
      async () =>
        new Promise(resolve => {
          releaseSlow = () =>
            resolve({ items: [user('stale')], pageInfo: {}, totalItems: 1 });
        }),
    );
    rerender({ searchText: 'slow', enabled: true });
    await waitFor(() => expect(result.current.loadingState).toBe('loading'));
    rerender({ searchText: 'carol', enabled: true });
    await waitFor(() =>
      expect(names(result.current.entities)).toEqual(['carol']),
    );
    await act(async () => releaseSlow());
    expect(names(result.current.entities)).toEqual(['carol']);
  });

  it('keeps filters on fields that must exist', async () => {
    const catalogApi = catalogApiMock({
      entities: [
        { ...user('alice'), spec: { profile: { email: 'a@example.com' } } },
        user('bob'),
      ],
    });
    const { result } = renderHook(
      () =>
        useEntitySelectionOptions({
          filter: { 'spec.profile.email': CATALOG_FILTER_EXISTS },
          searchText: '',
        }),
      {
        wrapper: ({ children }) => (
          <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
            {children}
          </TestApiProvider>
        ),
      },
    );
    await waitFor(() =>
      expect(names(result.current.entities)).toEqual(['alice']),
    );
  });

  it('reports failures', async () => {
    const catalogApi = catalogApiMock.mock({
      queryEntities: jest.fn().mockRejectedValue(new Error('boom')),
    });
    const { result } = renderHook(
      () => useEntitySelectionOptions({ searchText: '' }),
      {
        wrapper: ({ children }) => (
          <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
            {children}
          </TestApiProvider>
        ),
      },
    );
    await waitFor(() => expect(result.current.loadingState).toBe('error'));
    expect(result.current.error).toEqual(new Error('boom'));
  });
});
