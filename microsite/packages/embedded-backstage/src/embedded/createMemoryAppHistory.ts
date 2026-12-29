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

import type {
  AppHistoryAction,
  AppHistoryApi,
  AppHistorySnapshot,
  AppLocation,
  AppNavigate,
} from '@backstage/frontend-plugin-api';

interface Entry {
  key: string;
  location: AppLocation;
}

const EXTERNAL_TARGET = /^([a-z][a-z0-9+.-]*:|\/\/)/i;
const EXECUTABLE_TARGET = /^\s*(javascript|data|vbscript):/i;

function isExternal(to: string): boolean {
  return EXTERNAL_TARGET.test(to);
}

function sanitizeExternal(to: string): string {
  return EXECUTABLE_TARGET.test(to) ? 'about:blank' : to;
}

/**
 * An implementation of the Backstage `AppHistoryApi` that keeps the location in memory.
 *
 * The default implementation of a Backstage app owns `window.history`. That doesn't work for
 * apps that are embedded in a page that they don't own, and even less when there is more than
 * one app on the page. With an in-memory history every app has its own, independent location
 * that is never reflected in the address bar.
 */
export function createMemoryAppHistory(initialPath = '/'): AppHistoryApi {
  let nextKey = 0;
  const createKey = () => `memory-${nextKey++}`;

  const resolve = (to: string, current?: AppLocation): Omit<AppLocation, 'state'> => {
    if (to !== '' && !/^[/?#]/.test(to)) {
      throw new Error(`Relative navigation target '${to}' is not supported, use an absolute path`);
    }
    // Empty, query-only and hash-only targets stay on the current path.
    const url = new URL(to, `http://localhost${current?.pathname ?? '/'}`);
    return { pathname: url.pathname, search: url.search, hash: url.hash };
  };

  const entries: Entry[] = [
    { key: createKey(), location: { ...resolve(initialPath), state: undefined } },
  ];
  let index = 0;
  let snapshot = createSnapshot();
  const listeners = new Set<() => void>();

  function createSnapshot(action?: AppHistoryAction): AppHistorySnapshot {
    const { key, location } = entries[index];
    return { location, action, entry: { key, index }, length: entries.length };
  }

  function publish(action: AppHistoryAction) {
    snapshot = createSnapshot(action);
    for (const listener of [...listeners]) {
      listener();
    }
  }

  const navigate: AppNavigate = (
    to: string | number,
    options?: { replace?: boolean; state?: unknown },
  ) => {
    if (typeof to === 'number') {
      const target = Math.min(Math.max(index + to, 0), entries.length - 1);
      if (target !== index) {
        index = target;
        publish('POP');
      }
      return;
    }
    if (isExternal(to)) {
      // Only links that leave the embedded app are handled by the browser.
      const url = sanitizeExternal(to);
      if (options?.replace) {
        window.location.replace(url);
      } else {
        window.location.assign(url);
      }
      return;
    }
    const location = { ...resolve(to, entries[index].location), state: options?.state };
    if (options?.replace) {
      entries[index] = { key: entries[index].key, location };
    } else {
      entries.splice(index + 1, entries.length, { key: createKey(), location });
      index += 1;
    }
    publish(options?.replace ? 'REPLACE' : 'PUSH');
  };

  return {
    navigate,
    getSnapshot: () => snapshot,
    subscribe(listener) {
      // Wrapped, so that the same listener can be subscribed more than once.
      const handler = () => listener();
      listeners.add(handler);
      return () => {
        listeners.delete(handler);
      };
    },
    createHref(to) {
      if (isExternal(to)) {
        return sanitizeExternal(to);
      }
      const { pathname, search, hash } = resolve(to, entries[index].location);
      return `${pathname}${search}${hash}`;
    },
  };
}
