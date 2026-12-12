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

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { PageBlueprint, coreApis } from '@backstage/frontend-plugin-api';
import { createMemoryHistory } from '@tanstack/history';
import {
  AnyRoute,
  Link,
  Outlet,
  RouterProvider,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  useNavigate,
} from '@tanstack/react-router';
import { createTanStackPageRouter } from './TanStackPageRouter';

/**
 * A small TanStack app, written the way it would be outside Backstage: a
 * layout route, nested routes with path params, a loader, validated search
 * params, router context, relative and absolute links, and imperative
 * navigation.
 *
 * The same route definitions run twice: standalone under `basepath: '/tools'`,
 * the way TanStack serves an app below a path prefix, and inside Backstage as
 * a page mounted at `/tools`. Everything asserted in both modes is something a
 * TanStack app keeps when it moves into Backstage. The differences, which are
 * what a migration guide has to cover, are:
 *
 * - The adapter requires `basepath` to stay at `/`, so the layout attaches at
 *   each of the page's mount paths instead of as a pathless route.
 * - Absolute targets resolve against the app root rather than the page.
 * - Going up to the layout gives `/tools` rather than the basepath's `/tools/`.
 */

type AppContext = { greeting: string };

/**
 * Builds the route tree. Standalone, the layout is a pathless route below the
 * root. In Backstage, it is a route at each of the page's mount paths.
 */
function createToolsRouteTree(layoutPaths: readonly (string | undefined)[]) {
  const rootRoute = createRootRouteWithContext<AppContext>()({
    component: Outlet,
  });
  return rootRoute.addChildren(
    layoutPaths.map(layoutPath => createToolsRoutes(rootRoute, layoutPath)),
  ) as AnyRoute;
}

function createToolsRoutes(rootRoute: AnyRoute, layoutPath?: string) {
  const layoutRoute = createRoute({
    getParentRoute: () => rootRoute,
    ...(layoutPath ? { path: layoutPath } : { id: 'layout' }),
    component: function Layout() {
      const { greeting } = layoutRoute.useRouteContext() as AppContext;
      return (
        <>
          <p>{greeting}</p>
          <Outlet />
        </>
      );
    },
  });

  const indexRoute = createRoute({
    getParentRoute: () => layoutRoute,
    path: '/',
    component: function ItemList() {
      return (
        <>
          <h1>Items</h1>
          <Link
            from={indexRoute.fullPath}
            to="./items/$itemId"
            params={{ itemId: '1' }}
          >
            Relative item
          </Link>
          <Link to="/items/$itemId" params={{ itemId: '2' }}>
            Absolute item
          </Link>
        </>
      );
    },
  });

  const itemRoute = createRoute({
    getParentRoute: () => layoutRoute,
    path: 'items/$itemId',
    validateSearch: (search: Record<string, unknown>) => ({
      tab: search.tab === 'history' ? 'history' : 'details',
    }),
    loader: ({ params }) => ({ name: `Item ${params.itemId}` }),
    component: function Item() {
      const { name } = itemRoute.useLoaderData();
      const { itemId } = itemRoute.useParams();
      const { tab } = itemRoute.useSearch();
      const navigate = useNavigate({ from: itemRoute.fullPath });
      return (
        <>
          <h1>{name}</h1>
          <p>
            Item {itemId}, tab {tab}
          </p>
          <Link from={itemRoute.fullPath} to="." search={{ tab: 'history' }}>
            History tab
          </Link>
          <Link from={itemRoute.fullPath} to="../..">
            Back to list
          </Link>
          <button
            onClick={() =>
              navigate({
                to: '.',
                params: { itemId: '3' },
                search: { tab: 'details' },
              })
            }
          >
            Next item
          </button>
        </>
      );
    },
  });

  return layoutRoute.addChildren([indexRoute, itemRoute]);
}

const context: AppContext = { greeting: 'Hello from context' };

function renderStandalone(initialPath: string) {
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({
    routeTree: createToolsRouteTree([undefined]),
    history,
    basepath: '/tools',
    context,
  });
  render(<RouterProvider router={router} />);
  return {
    pathname: () => history.location.pathname + history.location.search,
  };
}

const ToolsPageRouter = createTanStackPageRouter({
  createRouter: ({ history, routePaths }) =>
    createRouter({
      routeTree: createToolsRouteTree(routePaths),
      history,
      context,
    }),
});

function renderInBackstage(initialPath: string) {
  const page = PageBlueprint.make({
    name: 'tools',
    params: {
      path: '/tools',
      loader: async () => <ToolsPageRouter />,
    },
  });
  const { apis } = renderTestApp({
    extensions: [page],
    initialRouteEntries: [initialPath],
  });
  const appHistory = apis.get(coreApis.appHistory)!;
  return {
    pathname: () => {
      const { location } = appHistory.getSnapshot();
      return location.pathname + location.search;
    },
  };
}

const href = (name: string) =>
  screen.getByRole('link', { name }).getAttribute('href');

describe.each([
  // Standalone, going up to the layout keeps the basepath's trailing slash
  ['standalone', renderStandalone, '/tools/'],
  ['in Backstage', renderInBackstage, '/tools'],
])('a TanStack app %s', (_mode, renderApp, listPath) => {
  it('should render nested routes with context, params, loaders and search', async () => {
    renderApp('/tools/items/7?tab=history');

    expect(
      await screen.findByRole('heading', { name: 'Item 7' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Hello from context')).toBeInTheDocument();
    expect(screen.getByText('Item 7, tab history')).toBeInTheDocument();
  });

  it('should resolve and follow relative links and imperative navigation', async () => {
    const user = userEvent.setup();
    const app = renderApp('/tools');

    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(href('Relative item')).toBe('/tools/items/1');

    await user.click(screen.getByRole('link', { name: 'Relative item' }));
    expect(
      await screen.findByRole('heading', { name: 'Item 1' }),
    ).toBeInTheDocument();
    // TanStack writes the validated search defaults into the URL
    expect(app.pathname()).toBe('/tools/items/1?tab=details');
    expect(href('History tab')).toBe('/tools/items/1?tab=history');
    expect(href('Back to list')).toBe(listPath);

    await user.click(screen.getByRole('link', { name: 'History tab' }));
    expect(await screen.findByText('Item 1, tab history')).toBeInTheDocument();
    expect(app.pathname()).toBe('/tools/items/1?tab=history');

    await user.click(screen.getByRole('button', { name: 'Next item' }));
    expect(
      await screen.findByRole('heading', { name: 'Item 3' }),
    ).toBeInTheDocument();
    expect(app.pathname()).toBe('/tools/items/3?tab=details');

    await user.click(screen.getByRole('link', { name: 'Back to list' }));
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(app.pathname()).toBe(listPath);
  });
});

describe('differences between a standalone TanStack app and one in Backstage', () => {
  it('should resolve absolute targets against the basepath standalone', async () => {
    renderStandalone('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(href('Absolute item')).toBe('/tools/items/2');
  });

  it('should resolve absolute targets against the app root in Backstage', async () => {
    renderInBackstage('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    // There is no basepath, so an absolute target leaves the page. The app
    // has to write `/tools/items/$itemId`, or use a relative target.
    expect(href('Absolute item')).toBe('/items/2');
  });
});
