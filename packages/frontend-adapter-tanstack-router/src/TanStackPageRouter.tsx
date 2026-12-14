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

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ComponentType,
  type ReactNode,
} from 'react';
import { useApi, useApiHolder, coreApis } from '@backstage/frontend-plugin-api';
import {
  useRouteMatches,
  isExternalTarget,
  sanitizeHref,
} from '@internal/frontend';
import {
  RoutingProvider,
  type RoutingIntegration,
} from '@backstage/frontend-plugin-api/routing';

import type { RouterHistory } from '@tanstack/history';
import {
  useRouter,
  useMatch,
  useLocation,
  RouterProvider,
  type AnyRouter,
} from '@tanstack/react-router';
import { createTanStackHistory } from './createTanStackHistory';

/** Resolves authored targets using the same route scope as a native TanStack Link. */
function useAdapterNavigation(): RoutingIntegration {
  const history = useApi(coreApis.appHistory);
  const router = useRouter();
  const from = useMatch({
    strict: false,
    select: (match): string => match.fullPath,
  });
  const location = useLocation();
  const resolve = (to: string) => {
    const safeTo = sanitizeHref(to);
    if (isExternalTarget(safeTo)) {
      return safeTo;
    }
    // TanStack exposes search and hash as separate options, while this contract accepts string targets.
    const url = new URL(safeTo, 'http://backstage.local');
    const pathname = safeTo.split(/[?#]/, 1)[0];
    return router.buildLocation({
      from,
      to: pathname || location.pathname,
      search: router.options.parseSearch!(url.search),
      hash: url.hash.slice(1),
    }).href;
  };
  return {
    createHref: to => history.createHref(resolve(to)),
    navigate: (to, options) => {
      const target = resolve(to);
      if (isExternalTarget(target)) {
        history.navigate(target, options);
      } else {
        void router.navigate({
          href: target,
          replace: options?.replace,
          state: options?.state as Record<string, unknown>,
        });
      }
    },
    pathname: new URL(
      history.createHref(location.pathname),
      'http://backstage.local',
    ).pathname,
  };
}

// Content changes without rebuilding the route tree or losing router state.
const PageContentContext = createContext<ReactNode>(undefined);

/**
 * Renders the opaque page content supplied by the Backstage page blueprint.
 * Place this in a route component when using `createTanStackPageRouter` with
 * a plugin-owned route tree.
 *
 * @public
 */
export function TanStackPageContent() {
  return <>{useContext(PageContentContext)}</>;
}

/** Options for {@link createTanStackPageRouter}. @public */
export interface CreateTanStackPageRouterOptions {
  /**
   * Creates the TanStack router using history projected from the framework.
   * The route tree may render `TanStackPageContent` wherever the opaque
   * Backstage page element belongs.
   */
  createRouter(options: {
    history: RouterHistory;
    /**
     * App-absolute mount patterns in TanStack syntax. Optional static segments
     * produce multiple unique patterns. Mount a route tree at each pattern, never by
     * setting basepath. For `/`, attach the routes directly to the root route.
     */
    routePaths: readonly string[];
  }): AnyRouter;
}

/**
 * Creates a page-router component backed by a plugin-owned TanStack route
 * tree. Render the result inside the lazily loaded page or sub-page component that
 * should get the context.
 *
 * Call this once, at module scope. Each call returns a new component type. A
 * call inside a render body therefore hands React a different type on every
 * render. That unmounts and remounts the whole page subtree, and throws away
 * page state, scroll position and in-flight requests.
 *
 * Without a page mount or a registered `AppHistoryApi`, the component renders
 * its children unchanged without calling `createRouter`. This lets the same
 * page render in the old frontend system and in standalone tests.
 *
 * @public
 */
export function createTanStackPageRouter(
  options: CreateTanStackPageRouterOptions,
): ComponentType<{ children?: ReactNode }> {
  return function TanStackPageRouterAdapter(props: { children?: ReactNode }) {
    const mount = useRouteMatches().at(-1);
    const routePattern = mount?.routePattern;
    const appHistory = useApiHolder().get(coreApis.appHistory);
    const scoped = useMemo(() => {
      if (!routePattern || !appHistory) {
        return undefined;
      }
      const history = createTanStackHistory(appHistory);
      // TanStack supports optional parameters, but not optional static segments.
      // Expand only the latter so parameter changes keep the same route tree.
      const routePaths = routePattern
        .replace(/\/\*$/, '')
        .split('/')
        .filter(Boolean)
        .reduce<string[]>(
          (paths, segment) => {
            const param = segment.match(/^:([\w-]+)(\?)?$/);
            let part = segment.replace(/\?$/, '');
            let expandOptional = segment.endsWith('?');
            if (param) {
              part = `$${param[1]}`;
              if (param[2] && /^[a-zA-Z_$][\w$]*$/.test(param[1])) {
                part = `{-$${param[1]}}`;
                expandOptional = false;
              }
            }
            const included = paths.map(path => `${path}/${part}`);
            return expandOptional ? [...included, ...paths] : included;
          },
          [''],
        )
        .map(path => path || '/');
      const router = options.createRouter({
        history,
        routePaths: [...new Set(routePaths)],
      });
      if (router.basepath !== '/') {
        throw new Error(
          'TanStack page routers must use the app root as basepath. Mount routes using routePaths instead.',
        );
      }
      return { router, history };
    }, [appHistory, routePattern]);
    const lifecycleRef = useRef<{
      generation: number;
      history?: RouterHistory;
    }>({ generation: 0 });

    useEffect(() => {
      if (!scoped) {
        return undefined;
      }
      const { history } = scoped;
      const generation = lifecycleRef.current.generation + 1;
      lifecycleRef.current = { generation, history };
      return () => {
        // StrictMode replays effects with the same history. Dispose only if
        // the replay has not reclaimed it, or a different history replaced it.
        queueMicrotask(() => {
          const current = lifecycleRef.current;
          if (
            current.history !== history ||
            current.generation === generation
          ) {
            history.destroy();
            if (current.history === history) {
              lifecycleRef.current = { generation: current.generation };
            }
          }
        });
      };
    }, [scoped]);

    if (!scoped) {
      return <>{props.children}</>;
    }

    return (
      <PageContentContext.Provider value={props.children}>
        <RoutingProvider useRoutingIntegration={useAdapterNavigation}>
          <RouterProvider router={scoped.router} />
        </RoutingProvider>
      </PageContentContext.Provider>
    );
  };
}
