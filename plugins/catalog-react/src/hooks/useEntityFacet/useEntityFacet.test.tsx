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
import { TestApiProvider } from '@backstage/test-utils';
import { renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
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
});
