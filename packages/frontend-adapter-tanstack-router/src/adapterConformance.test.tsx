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

// eslint-disable-next-line @backstage/no-relative-monorepo-imports
import { testPageRouter } from '../../frontend-test-utils/src/__testUtils__/testPageRouter';
import { useState } from 'react';
import '@testing-library/jest-dom';
import {
  Link,
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  useSearch,
} from '@tanstack/react-router';
import {
  TanStackPageContent,
  createTanStackPageRouter,
} from './TanStackPageRouter';

/**
 * Page router adapter conformance.
 *
 * Exercises framework-selected subpages, navigation, and state preservation
 * with the TanStack adapter, using a route tree the way a TanStack plugin
 * declares its own pages. `TanStackPageRouter` is built the same way, from a
 * catch-all route tree.
 */

/** A page route at each mount, with a `deep` route below it. */
const PluginPageRouter = createTanStackPageRouter({
  createRouter: ({ history, routePaths }) => {
    const rootRoute = createRootRoute({ component: Outlet });
    const routeTree = rootRoute.addChildren(
      routePaths.map(routePath => {
        const pageRoute = createRoute({
          getParentRoute: () => rootRoute,
          path: routePath,
          component: () => (
            <>
              <TanStackPageContent />
              <Outlet />
            </>
          ),
        });
        const deepRoute = createRoute({
          getParentRoute: () => pageRoute,
          path: 'deep',
          component: () => <span data-testid="deep">deep</span>,
        });
        return pageRoute.addChildren([deepRoute]);
      }),
    );
    return createRouter({ routeTree, history });
  },
});

/**
 * The page content, written with this adapter's routing library. Carries a
 * piece of in-page state that a remount would reset, what the library makes
 * of the current search params, and a link to the `deep` route below the
 * sub-page's own mount.
 */
function SubPageProbe(props: { name: string }) {
  const [bumped, setBumped] = useState(0);
  const search = useSearch({ strict: false }) as { q?: string };
  return (
    <div>
      <span data-testid="sub-page">{props.name}</span>
      <span data-testid="bumped">{bumped}</span>
      <span data-testid="lib-query">{search.q ?? ''}</span>
      <button type="button" onClick={() => setBumped(n => n + 1)}>
        Bump
      </button>
      <Link to="./deep">Deep</Link>
    </div>
  );
}

testPageRouter({
  name: 'TanStack Router',
  PageRouter: PluginPageRouter,
  SubPageProbe,
});
