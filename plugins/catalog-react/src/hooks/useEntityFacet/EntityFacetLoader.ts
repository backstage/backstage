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
import { IdentityApi } from '@backstage/core-plugin-api';
import { durationToMilliseconds, HumanDuration } from '@backstage/types';
import DataLoader from 'dataloader';
import { requestKey, scopeKey } from './requestKey';

/** One value of an entity facet, and how many entities have it. */
export type EntityFacetValue = {
  value: string;
  count: number;
};

/**
 * A request for the values of a single entity facet, optionally limited to
 * the entities that match a filter.
 */
export type EntityFacetRequest = Omit<GetEntityFacetsRequest, 'facets'> & {
  facet: string;
};

/** Options for {@link EntityFacetLoader}. */
export type EntityFacetLoaderOptions = {
  catalogApi: CatalogApi;
  /**
   * Used to tell whose remembered facets are stored. Remembered facets are
   * only used once the signed-in user is known to be the one they were
   * loaded for, and are discarded if they belong to another user. Without
   * an identity API, facets are only remembered for this page load.
   */
  identityApi?: IdentityApi;
  /**
   * Where facets are remembered between page loads. Defaults to the
   * browser's local storage; null remembers them for this page load only.
   */
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** The local storage key to remember facets under. */
  storageKey?: string;
  /**
   * How long to wait for more requests before loading a batch. Facet pickers
   * that mount together are loaded in one catalog call.
   */
  batchDelay?: HumanDuration;
  /** How long remembered facets may be used after they were loaded. */
  maxAge?: HumanDuration;
};

type StoredEntry = { values: EntityFacetValue[]; checkedAt: number };
type Stored = { user?: string; entries: Record<string, StoredEntry> };

const DEFAULT_STORAGE_KEY = 'backstage:catalog:entity-facets';
const DEFAULT_BATCH_DELAY: HumanDuration = { milliseconds: 10 };
const DEFAULT_MAX_AGE: HumanDuration = { days: 7 };
// Filtered requests vary with every combination of filters that a user picks,
// so only this many of the most recent results are kept in memory.
const MAX_LOADED = 100;

// Sorts by value, the same way on every database. The catalog returns facets
// ordered by the database collation, which differs between databases.
function sortByValue(values: EntityFacetValue[]): EntityFacetValue[] {
  return [...values].sort((a, b) => a.value.localeCompare(b.value));
}

// Only facets over the whole catalog are remembered between page loads.
// Filtered requests vary too much to be worth storing.
function isUnscoped(request: EntityFacetRequest): boolean {
  return request.filter === undefined && request.query === undefined;
}

function isFacetValue(value: unknown): value is EntityFacetValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as EntityFacetValue).value === 'string' &&
    typeof (value as EntityFacetValue).count === 'number'
  );
}

function defaultStorage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    // Accessing local storage throws when it is disabled.
    return null;
  }
}

/**
 * Loads entity facets through the catalog API, for {@link useEntityFacet}.
 *
 * @remarks
 *
 * Requests made within a short delay of each other are loaded together, one
 * catalog call per filter, and a request that is already loading is not sent
 * again.
 *
 * Facets over the whole catalog are remembered in the browser's local storage,
 * together with the user they were loaded for, so that the next page load can
 * render them right away. The values depend on the user's permissions, so
 * they are only used once the signed-in user is known to be the same, and a
 * different signed-in user discards them. They are only for display: storage
 * is best effort, and anything unreadable counts as nothing remembered.
 */
export class EntityFacetLoader {
  readonly #catalogApi: CatalogApi;
  readonly #storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  readonly #storageKey: string;
  readonly #maxAgeMs: number;
  readonly #batchDelayMs: number;
  readonly #loaders = new Map<string, DataLoader<string, EntityFacetValue[]>>();
  readonly #inflight = new Map<string, Promise<EntityFacetValue[]>>();
  // Values loaded during this page load, by request key.
  readonly #loaded = new Map<string, EntityFacetValue[]>();
  // The unscoped ones among them, by facet.
  readonly #loadedUnscoped = new Map<string, EntityFacetValue[]>();
  readonly #listeners = new Set<() => void>();
  #stored: Stored | undefined;
  #user: string | undefined;
  #rememberedVersion = 0;

  constructor(options: EntityFacetLoaderOptions) {
    this.#catalogApi = options.catalogApi;
    this.#storage =
      options.storage === undefined ? defaultStorage() : options.storage;
    this.#storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
    this.#maxAgeMs = durationToMilliseconds(options.maxAge ?? DEFAULT_MAX_AGE);

    this.#batchDelayMs = durationToMilliseconds(
      options.batchDelay ?? DEFAULT_BATCH_DELAY,
    );

    options.identityApi?.getBackstageIdentity().then(
      ({ userEntityRef }) => this.#setUser(userEntityRef),
      () => {
        // Without a known user, remembered facets stay as they are.
      },
    );
  }

  /**
   * Returns the values last seen for this request, if they are remembered,
   * without waiting. They may be outdated.
   */
  getRememberedFacet(
    request: EntityFacetRequest,
  ): EntityFacetValue[] | undefined {
    const key = requestKey(request);
    const loaded = this.#loaded.get(key);
    if (loaded || !isUnscoped(request)) {
      return loaded;
    }
    const stored = this.#readStored();
    // Stored facets depend on the permissions of the user they were loaded
    // for, so they are only used once the current user is known to match.
    if (this.#user === undefined || stored.user !== this.#user) {
      return undefined;
    }
    const entry = stored.entries[request.facet];
    if (!entry || Date.now() - entry.checkedAt > this.#maxAgeMs) {
      return undefined;
    }
    return entry.values;
  }

  /**
   * Changes whenever the remembered values may have changed, which happens
   * once the signed-in user is known. For use with `useSyncExternalStore`.
   */
  get rememberedVersion(): number {
    return this.#rememberedVersion;
  }

  /**
   * Calls the listener when {@link EntityFacetLoader.rememberedVersion}
   * changes. Returns an unsubscribe function.
   */
  onRememberedChange(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  /** Loads the current values for this request, sorted by value. */
  getFacet(request: EntityFacetRequest): Promise<EntityFacetValue[]> {
    const key = requestKey(request);
    const inflight = this.#inflight.get(key);
    if (inflight) {
      return inflight;
    }
    const promise = this.#loaderFor(request)
      .load(request.facet)
      .then(
        values => {
          this.#inflight.delete(key);
          this.#loaded.delete(key);
          this.#loaded.set(key, values);
          if (this.#loaded.size > MAX_LOADED) {
            // Maps iterate in insertion order, so this is the oldest result.
            this.#loaded.delete(this.#loaded.keys().next().value!);
          }
          if (isUnscoped(request)) {
            this.#loadedUnscoped.set(request.facet, values);
            this.#remember(request.facet, values);
          }
          return values;
        },
        error => {
          this.#inflight.delete(key);
          throw error;
        },
      );
    this.#inflight.set(key, promise);
    return promise;
  }

  // Each scope is batched on its own, so that a slow catalog call for one
  // scope doesn't hold back the facets of another. A scope's loader is
  // dropped once its batch is dispatched, so filtered scopes don't pile up.
  #loaderFor(request: EntityFacetRequest) {
    const key = scopeKey(request);
    let loader = this.#loaders.get(key);
    if (!loader) {
      const { filter, query } = request;
      loader = new DataLoader<string, EntityFacetValue[]>(
        facets => this.#loadBatch({ filter, query }, facets),
        {
          cache: false,
          batchScheduleFn: callback =>
            setTimeout(() => {
              this.#loaders.delete(key);
              callback();
            }, this.#batchDelayMs),
        },
      );
      this.#loaders.set(key, loader);
    }
    return loader;
  }

  async #loadBatch(
    scope: Omit<EntityFacetRequest, 'facet'>,
    facets: readonly string[],
  ): Promise<Array<EntityFacetValue[] | Error>> {
    const { filter, query } = scope;
    try {
      const response = await this.#catalogApi.getEntityFacets({
        ...(filter !== undefined && { filter }),
        ...(query !== undefined && { query }),
        facets: [...new Set(facets)],
      });
      return facets.map(facet => sortByValue(response.facets[facet] ?? []));
    } catch (error) {
      // DataLoader only treats Error instances as failures.
      const failure = error instanceof Error ? error : new Error(String(error));
      return facets.map(() => failure);
    }
  }

  #readStored(): Stored {
    if (this.#stored) {
      return this.#stored;
    }
    let stored: Stored = { entries: {} };
    try {
      const raw = this.#storage?.getItem(this.#storageKey);
      const parsed = raw ? JSON.parse(raw) : undefined;
      if (parsed && typeof parsed === 'object' && parsed.entries) {
        const entries: Record<string, StoredEntry> = {};
        for (const [facet, entry] of Object.entries(parsed.entries)) {
          const e = entry as StoredEntry;
          if (
            e &&
            typeof e.checkedAt === 'number' &&
            Array.isArray(e.values) &&
            e.values.every(isFacetValue)
          ) {
            entries[facet] = {
              values: sortByValue(e.values),
              checkedAt: e.checkedAt,
            };
          }
        }
        stored = {
          user: typeof parsed.user === 'string' ? parsed.user : undefined,
          entries,
        };
      }
    } catch {
      // Unreadable storage counts as nothing remembered.
    }
    this.#stored = stored;
    return stored;
  }

  #writeStored(stored: Stored) {
    this.#stored = stored;
    try {
      this.#storage?.setItem(this.#storageKey, JSON.stringify(stored));
    } catch {
      // Remembering is best effort; a full or unavailable storage only means
      // that the next page load waits for the facets.
    }
  }

  #remember(facet: string, values: EntityFacetValue[]) {
    if (this.#user === undefined) {
      // Facets can't be stored without knowing whose they are. Those loaded
      // before the user is known are stored once it is.
      return;
    }
    const stored = this.#readStored();
    const now = Date.now();
    const entries: Record<string, StoredEntry> = {};
    for (const [f, entry] of Object.entries(stored.entries)) {
      if (now - entry.checkedAt <= this.#maxAgeMs) {
        entries[f] = entry;
      }
    }
    entries[facet] = { values, checkedAt: now };
    this.#writeStored({ user: this.#user, entries });
  }

  #setUser(user: string) {
    this.#user = user;
    const stored = this.#readStored();
    // Stored facets of anyone else, or of an unknown user, are discarded.
    // Facets loaded during this page load were loaded for the current user
    // and are kept.
    const entries: Record<string, StoredEntry> =
      stored.user === user ? { ...stored.entries } : {};
    const now = Date.now();
    for (const [facet, values] of this.#loadedUnscoped) {
      entries[facet] = { values, checkedAt: now };
    }
    this.#writeStored({ user, entries });
    this.#rememberedVersion += 1;
    for (const listener of this.#listeners) {
      listener();
    }
  }
}
