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

import { CatalogApi, GetEntityFacetsRequest } from '@backstage/catalog-client';
import isEqual from 'lodash/isEqual';
import { TestApiProvider } from '@backstage/test-utils';
import { renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import {
  BackstageUserIdentity,
  identityApiRef,
} from '@backstage/core-plugin-api';
import { act } from 'react';
import { catalogApiRef } from '../../api';
import { catalogApiMock } from '../../testUtils';
import { useEntityFacet } from './useEntityFacet';

function facets(values: Record<string, string[]>) {
  return {
    facets: Object.fromEntries(
      Object.entries(values).map(([facet, vs]) => [
        facet,
        vs.map(value => ({ value, count: 1 })),
      ]),
    ),
  };
}

function render(catalogApi: CatalogApi, filter?: { kind: string }) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
      {children}
    </TestApiProvider>
  );
  return renderHook(
    (props: { filter?: { kind: string } }) =>
      useEntityFacet('kind', { filter: props.filter }),
    { wrapper, initialProps: { filter } },
  );
}

describe('useEntityFacet', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads the facet from the catalog', async () => {
    const catalogApi = catalogApiMock.mock({
      getEntityFacets: jest.fn(async () => facets({ kind: ['Component'] })),
    });
    const { result } = render(catalogApi);

    expect(result.current).toEqual({ loading: true });
    await waitFor(() =>
      expect(result.current).toEqual({
        loading: false,
        values: [{ value: 'Component', count: 1 }],
      }),
    );
    expect(catalogApi.getEntityFacets).toHaveBeenCalledWith({
      facets: ['kind'],
    });
  });

  it('returns remembered values right away, then the current ones', async () => {
    const getEntityFacets = jest.fn(async () => facets({ kind: ['Old'] }));
    const catalogApi = catalogApiMock.mock({ getEntityFacets });
    const first = render(catalogApi);
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    first.unmount();

    getEntityFacets.mockImplementation(async () => facets({ kind: ['New'] }));
    const { result } = render(catalogApi);

    expect(result.current).toEqual({
      loading: false,
      values: [{ value: 'Old', count: 1 }],
    });
    await waitFor(() =>
      expect(result.current).toEqual({
        loading: false,
        values: [{ value: 'New', count: 1 }],
      }),
    );
  });

  it('does not render again when the current values equal the remembered ones', async () => {
    const getEntityFacets = jest.fn(async () => facets({ kind: ['Same'] }));
    const catalogApi = catalogApiMock.mock({ getEntityFacets });
    const first = render(catalogApi);
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    first.unmount();

    let renders = 0;
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
        {children}
      </TestApiProvider>
    );
    const { result } = renderHook(
      () => {
        renders += 1;
        return useEntityFacet('kind');
      },
      { wrapper },
    );
    const initial = result.current;
    expect(initial).toEqual({
      loading: false,
      values: [{ value: 'Same', count: 1 }],
    });
    const rendersBefore = renders;

    await waitFor(() => expect(getEntityFacets).toHaveBeenCalledTimes(2));
    await new Promise(r => setTimeout(r, 20));
    expect(renders).toBe(rendersBefore);
    expect(result.current).toBe(initial);
  });

  it('keeps remembered values and reports the error when loading fails', async () => {
    const getEntityFacets = jest.fn(async () => facets({ kind: ['Old'] }));
    const catalogApi = catalogApiMock.mock({ getEntityFacets });
    const first = render(catalogApi);
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    first.unmount();

    const error = new Error('boom');
    getEntityFacets.mockRejectedValue(error);
    const { result } = render(catalogApi);

    await waitFor(() =>
      expect(result.current).toEqual({
        loading: false,
        values: [{ value: 'Old', count: 1 }],
        error,
      }),
    );
  });

  it('returns no values and the error when nothing was remembered', async () => {
    const error = new Error('boom');
    const { result } = render(
      catalogApiMock.mock({
        getEntityFacets: jest.fn().mockRejectedValue(error),
      }),
    );

    await waitFor(() =>
      expect(result.current).toEqual({ loading: false, values: [], error }),
    );
  });

  it('loads again when the request changes, but not on rerenders', async () => {
    const getEntityFacets = jest.fn(async () => facets({ kind: ['A'] }));
    const { result, rerender } = render(
      catalogApiMock.mock({ getEntityFacets }),
      { kind: 'a' },
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    rerender({ filter: { kind: 'a' } });
    expect(getEntityFacets).toHaveBeenCalledTimes(1);

    rerender({ filter: { kind: 'b' } });
    expect(result.current).toEqual({ loading: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(getEntityFacets).toHaveBeenCalledTimes(2);
    expect(getEntityFacets).toHaveBeenLastCalledWith({
      filter: { kind: 'b' },
      facets: ['kind'],
    });
  });

  it('does not show outdated results when switching back to a request', async () => {
    let failA = false;
    const error = new Error('boom');
    const getEntityFacets = jest.fn(async (request: GetEntityFacetsRequest) => {
      if (failA && isEqual(request.filter, { kind: 'a' })) {
        throw error;
      }
      return facets({ kind: ['X'] });
    });
    const { result, rerender } = render(
      catalogApiMock.mock({ getEntityFacets }),
      { kind: 'a' },
    );
    await waitFor(() =>
      expect(result.current).toEqual({
        loading: false,
        values: [{ value: 'X', count: 1 }],
      }),
    );

    // Refreshing A fails, so it shows the remembered values and the error
    failA = true;
    rerender({ filter: { kind: 'b' } });
    rerender({ filter: { kind: 'a' } });
    await waitFor(() => expect(result.current.error).toBe(error));

    // A later refresh of A succeeds with the remembered values, which must
    // clear the error
    failA = false;
    rerender({ filter: { kind: 'b' } });
    rerender({ filter: { kind: 'a' } });
    await waitFor(() =>
      expect(result.current).toEqual({
        loading: false,
        values: [{ value: 'X', count: 1 }],
      }),
    );
  });

  it('does not load again when the user becomes known after loading', async () => {
    let resolveIdentity: (value: BackstageUserIdentity) => void = () => {};
    const identityApi = {
      getBackstageIdentity: () =>
        new Promise<BackstageUserIdentity>(resolve => {
          resolveIdentity = resolve;
        }),
    };
    const getEntityFacets = jest.fn(async () => facets({ kind: ['X'] }));
    const catalogApi = catalogApiMock.mock({ getEntityFacets });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [identityApiRef, identityApi],
        ]}
      >
        {children}
      </TestApiProvider>
    );
    const { result } = renderHook(() => useEntityFacet('kind'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      resolveIdentity({
        type: 'user',
        userEntityRef: 'user:default/alice',
        ownershipEntityRefs: [],
      });
    });
    // Leaves time for a batch that a rerun of the effect would schedule.
    await act(() => new Promise(r => setTimeout(r, 50)));
    expect(result.current).toEqual({
      loading: false,
      values: [{ value: 'X', count: 1 }],
    });
    expect(getEntityFacets).toHaveBeenCalledTimes(1);
  });
});
