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
import { catalogApiMock } from '../../testUtils';
import { IdentityApi } from '@backstage/core-plugin-api';
import { EntityFacetLoader } from './EntityFacetLoader';

class MemoryStorage {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

function facetsFor(facets: string[]) {
  return {
    facets: Object.fromEntries(
      facets.map(f => [f, [{ value: `${f}-value`, count: 1 }]]),
    ),
  };
}

const ALICE = 'user:default/alice';

// Lets the identity lookup in the loader constructor resolve.
const settle = () => new Promise(r => setTimeout(r, 0));

function setup(options?: {
  storage?: MemoryStorage | null;
  identityApi?: IdentityApi | null;
  getEntityFacets?: jest.Mock;
}) {
  const getEntityFacets =
    options?.getEntityFacets ??
    jest.fn(async ({ facets }: { facets: string[] }) => facetsFor(facets));
  const catalogApi = catalogApiMock.mock({ getEntityFacets });
  const storage =
    options?.storage === undefined ? new MemoryStorage() : options.storage;
  const api = new EntityFacetLoader({
    catalogApi,
    storage,
    storageKey: 'k',
    identityApi:
      options?.identityApi === undefined
        ? identity(ALICE)
        : options.identityApi ?? undefined,
  });
  return { api, getEntityFacets, storage };
}

function identity(userEntityRef: string): IdentityApi {
  return {
    getBackstageIdentity: async () => ({
      type: 'user',
      userEntityRef,
      ownershipEntityRefs: [],
    }),
  } as Partial<IdentityApi> as IdentityApi;
}

describe('EntityFacetLoader', () => {
  it('loads facets requested together in one call', async () => {
    const { api, getEntityFacets } = setup();

    const [kind, lifecycle] = await Promise.all([
      api.getFacet({ facet: 'kind' }),
      api.getFacet({ facet: 'spec.lifecycle' }),
    ]);

    expect(kind).toEqual([{ value: 'kind-value', count: 1 }]);
    expect(lifecycle).toEqual([{ value: 'spec.lifecycle-value', count: 1 }]);
    expect(getEntityFacets).toHaveBeenCalledTimes(1);
    expect(getEntityFacets).toHaveBeenCalledWith({
      facets: ['kind', 'spec.lifecycle'],
    });
  });

  it('makes one call per filter, ignoring key order', async () => {
    const { api, getEntityFacets } = setup();

    await Promise.all([
      api.getFacet({ facet: 'spec.type', filter: { kind: 'x', a: 'b' } }),
      api.getFacet({ facet: 'tags', filter: { a: 'b', kind: 'x' } }),
      api.getFacet({ facet: 'spec.type', filter: { kind: 'y' } }),
      api.getFacet({ facet: 'kind' }),
    ]);

    expect(getEntityFacets).toHaveBeenCalledTimes(3);
    expect(getEntityFacets).toHaveBeenCalledWith({
      filter: { kind: 'x', a: 'b' },
      facets: ['spec.type', 'tags'],
    });
    expect(getEntityFacets).toHaveBeenCalledWith({
      filter: { kind: 'y' },
      facets: ['spec.type'],
    });
    expect(getEntityFacets).toHaveBeenCalledWith({ facets: ['kind'] });
  });

  it('tells existence filters apart from no filter', async () => {
    const { api, getEntityFacets } = setup();
    await Promise.all([
      api.getFacet({ facet: 'kind', filter: { kind: 'component' } }),
      api.getFacet({
        facet: 'kind',
        filter: { kind: 'component', 'spec.owner': CATALOG_FILTER_EXISTS },
      }),
    ]);
    expect(getEntityFacets).toHaveBeenCalledTimes(2);
    expect(
      api.getRememberedFacet({
        facet: 'kind',
        filter: { kind: 'component', 'spec.type': CATALOG_FILTER_EXISTS },
      }),
    ).toBeUndefined();
  });

  it('does not send a request again while it is loading', async () => {
    let resolve: (value: unknown) => void = () => {};
    const getEntityFacets = jest.fn(
      () =>
        new Promise(r => {
          resolve = r;
        }),
    );
    const { api } = setup({ getEntityFacets });

    const first = api.getFacet({ facet: 'kind' });
    await new Promise(r => setTimeout(r, 50));
    const second = api.getFacet({ facet: 'kind' });
    resolve(facetsFor(['kind']));

    expect(await first).toBe(await second);
    expect(getEntityFacets).toHaveBeenCalledTimes(1);
  });

  it('rejects only the requests whose call failed', async () => {
    const getEntityFacets = jest.fn(
      async ({ facets, filter }: { facets: string[]; filter?: unknown }) => {
        if (filter) {
          throw new Error('boom');
        }
        return facetsFor(facets);
      },
    );
    const { api } = setup({ getEntityFacets });

    const failing = api.getFacet({ facet: 'tags', filter: { kind: 'x' } });
    const working = api.getFacet({ facet: 'kind' });

    await expect(failing).rejects.toThrow('boom');
    await expect(working).resolves.toEqual([{ value: 'kind-value', count: 1 }]);
  });

  it('rejects with an error when the catalog rejects with something else', async () => {
    const { api } = setup({
      getEntityFacets: jest.fn(() => Promise.reject('nope')),
    });
    await expect(api.getFacet({ facet: 'kind' })).rejects.toThrow('nope');
  });

  it('keeps only the most recent results in memory', async () => {
    const { api } = setup({ storage: null });
    for (let i = 0; i <= 100; i++) {
      await api.getFacet({ facet: 'tags', filter: { kind: `k${i}` } });
    }
    expect(
      api.getRememberedFacet({ facet: 'tags', filter: { kind: 'k0' } }),
    ).toBeUndefined();
    expect(
      api.getRememberedFacet({ facet: 'tags', filter: { kind: 'k100' } }),
    ).toHaveLength(1);
  });

  it('sorts values by value, including remembered ones', async () => {
    const storage = new MemoryStorage();
    storage.setItem(
      'k',
      JSON.stringify({
        user: ALICE,
        entries: {
          tags: {
            values: [
              { value: 'b', count: 1 },
              { value: 'a', count: 2 },
            ],
            checkedAt: Date.now(),
          },
        },
      }),
    );
    const { api } = setup({
      storage,
      getEntityFacets: jest.fn(async () => ({
        facets: {
          kind: [
            { value: 'b', count: 5 },
            { value: 'C', count: 1 },
            { value: 'a', count: 3 },
          ],
        },
      })),
    });
    await settle();

    expect(
      api.getRememberedFacet({ facet: 'tags' })!.map(v => v.value),
    ).toEqual(['a', 'b']);
    const kinds = await api.getFacet({ facet: 'kind' });
    expect(kinds.map(v => v.value)).toEqual(['a', 'b', 'C']);
  });

  it('returns an empty list for a facet missing from the response', async () => {
    const { api } = setup({
      getEntityFacets: jest.fn(async () => ({ facets: {} })),
    });
    await expect(api.getFacet({ facet: 'kind' })).resolves.toEqual([]);
  });

  it('remembers loaded facets for this page load, and whole-catalog ones in storage', async () => {
    const storage = new MemoryStorage();
    const { api } = setup({ storage });
    await settle();

    expect(api.getRememberedFacet({ facet: 'kind' })).toBeUndefined();
    await api.getFacet({ facet: 'kind' });
    await api.getFacet({ facet: 'spec.type', filter: { kind: 'x' } });

    expect(api.getRememberedFacet({ facet: 'kind' })).toEqual([
      { value: 'kind-value', count: 1 },
    ]);
    expect(
      api.getRememberedFacet({ facet: 'spec.type', filter: { kind: 'x' } }),
    ).toEqual([{ value: 'spec.type-value', count: 1 }]);

    // A new page load only remembers the whole-catalog facet.
    const next = setup({ storage }).api;
    await settle();
    expect(next.getRememberedFacet({ facet: 'kind' })).toEqual([
      { value: 'kind-value', count: 1 },
    ]);
    expect(
      next.getRememberedFacet({ facet: 'spec.type', filter: { kind: 'x' } }),
    ).toBeUndefined();
  });

  it('ignores stored facets that are too old', async () => {
    const storage = new MemoryStorage();
    storage.setItem(
      'k',
      JSON.stringify({
        user: ALICE,
        entries: {
          kind: {
            values: [{ value: 'old', count: 1 }],
            checkedAt: Date.now() - 8 * 24 * 60 * 60 * 1000,
          },
          tags: { values: [{ value: 'new', count: 1 }], checkedAt: Date.now() },
        },
      }),
    );
    const { api } = setup({ storage });
    await settle();

    expect(api.getRememberedFacet({ facet: 'kind' })).toBeUndefined();
    expect(api.getRememberedFacet({ facet: 'tags' })).toEqual([
      { value: 'new', count: 1 },
    ]);
  });

  it('treats unreadable storage as nothing remembered', async () => {
    const storage = new MemoryStorage();
    storage.setItem('k', '{not json');
    expect(setup({ storage }).api.getRememberedFacet({ facet: 'kind' })).toBe(
      undefined,
    );

    storage.setItem(
      'k',
      JSON.stringify({
        entries: { kind: { values: [{ value: 1 }], checkedAt: Date.now() } },
      }),
    );
    expect(setup({ storage }).api.getRememberedFacet({ facet: 'kind' })).toBe(
      undefined,
    );
  });

  it('works when storage throws or is unavailable', async () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
    } as unknown as MemoryStorage;
    for (const storage of [throwing, null]) {
      const { api } = setup({ storage });
      expect(api.getRememberedFacet({ facet: 'kind' })).toBeUndefined();
      await expect(api.getFacet({ facet: 'kind' })).resolves.toHaveLength(1);
      expect(api.getRememberedFacet({ facet: 'kind' })).toHaveLength(1);
    }
  });

  it("only uses remembered facets once the user is known, and discards another user's", async () => {
    const storage = new MemoryStorage();
    const alice = setup({ storage });
    await alice.api.getFacet({ facet: 'kind' });
    await alice.api.getFacet({ facet: 'tags' });
    await settle();
    expect(JSON.parse(storage.getItem('k')!).user).toBe(ALICE);

    // Alice's facets are used on her next page load, once she is known.
    const again = setup({ storage });
    const listener = jest.fn();
    again.api.onRememberedChange(listener);
    expect(again.api.getRememberedFacet({ facet: 'kind' })).toBeUndefined();
    await settle();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(again.api.getRememberedFacet({ facet: 'kind' })).toHaveLength(1);

    // Bob never sees them, not even before he is known.
    const bob = setup({ storage, identityApi: identity('user:default/bob') });
    expect(bob.api.getRememberedFacet({ facet: 'kind' })).toBeUndefined();
    await bob.api.getFacet({ facet: 'kind' });
    await settle();

    // Bob's own facet stays; Alice's other one is gone.
    expect(bob.api.getRememberedFacet({ facet: 'tags' })).toBeUndefined();
    const stored = JSON.parse(storage.getItem('k')!);
    expect(stored.user).toBe('user:default/bob');
    expect(Object.keys(stored.entries)).toEqual(['kind']);
  });

  it('only remembers facets for this page load without a known user', async () => {
    const storage = new MemoryStorage();
    storage.setItem(
      'k',
      JSON.stringify({
        entries: {
          kind: { values: [{ value: 'x', count: 1 }], checkedAt: Date.now() },
        },
      }),
    );
    const { api } = setup({ storage, identityApi: null });
    await settle();
    expect(api.getRememberedFacet({ facet: 'kind' })).toBeUndefined();

    await api.getFacet({ facet: 'tags' });
    expect(api.getRememberedFacet({ facet: 'tags' })).toHaveLength(1);
    expect(JSON.parse(storage.getItem('k')!).entries).not.toHaveProperty(
      'tags',
    );
  });

  it('delivers each filter as soon as its own call finishes', async () => {
    let resolveSlow: (value: unknown) => void = () => {};
    const getEntityFacets = jest.fn(async (request: { filter?: unknown }) => {
      if (request.filter === undefined) {
        await new Promise(resolve => {
          resolveSlow = resolve;
        });
      }
      return facetsFor(['kind']);
    });
    const { api } = setup({ getEntityFacets });
    const slow = api.getFacet({ facet: 'kind' });
    const fast = api.getFacet({ facet: 'kind', filter: { kind: 'a' } });

    await expect(fast).resolves.toHaveLength(1);
    expect(getEntityFacets).toHaveBeenCalledTimes(2);
    resolveSlow(undefined);
    await expect(slow).resolves.toHaveLength(1);
  });
});
