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

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { renderTestApp } from '@backstage/frontend-test-utils';
import {
  PageBlueprint,
  RouterLink,
  coreApis,
  createRouteRef,
  useRouteRef,
} from '@backstage/frontend-plugin-api';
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
  type LocationRewrite,
} from '@tanstack/react-router';
import {
  createTanStackPageRouter,
  useTanStackRouteRef,
} from './TanStackPageRouter';

/**
 * A small TanStack app, written the way it would be outside Backstage: a
 * layout, nested routes with path params, a loader, validated search params,
 * router context, absolute and relative targets, and imperative navigation.
 *
 * The same route tree runs standalone under `basepath: '/tools'`, the way
 * TanStack serves an app below a path prefix, and inside Backstage as a page
 * mounted at `/tools` with `standalone: true`. Everything asserted for both is
 * something the app keeps when it moves into Backstage.
 */

type AppContext = { greeting: string };

/** Everything the app rendered or loaded, in order. */
let log: string[] = [];

function createToolsRouteTree(extra?: () => ReactNode) {
  const rootRoute = createRootRouteWithContext<AppContext>()({
    component: function Layout() {
      const { greeting } = rootRoute.useRouteContext();
      const [count, setCount] = useState(0);
      return (
        <>
          <p>{greeting}</p>
          <button onClick={() => setCount(c => c + 1)}>Count {count}</button>
          <Outlet />
        </>
      );
    },
    notFoundComponent: () => {
      log.push('render not-found');
      return <p>Not found</p>;
    },
  });

  const listRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => (
      <>
        <h1>Items</h1>
        <Link to="/items/$itemId" params={{ itemId: '1' }}>
          Absolute item
        </Link>
        <Link to="./items/$itemId" params={{ itemId: '2' }}>
          Relative item
        </Link>
        {extra?.()}
      </>
    ),
  });

  const itemRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/items/$itemId',
    validateSearch: (search: Record<string, unknown>) => ({
      tab: search.tab === 'history' ? 'history' : 'details',
    }),
    loader: ({ params }) => {
      log.push(`load item ${params.itemId}`);
      return { name: `Item ${params.itemId}` };
    },
    component: function Item() {
      const { name } = itemRoute.useLoaderData();
      const { tab } = itemRoute.useSearch();
      const navigate = useNavigate({ from: itemRoute.fullPath });
      return (
        <>
          <h1>{name}</h1>
          <p>Tab {tab}</p>
          <Link from={itemRoute.fullPath} to="." search={{ tab: 'history' }}>
            History tab
          </Link>
          <Link to="/">Absolute list</Link>
          <Link from={itemRoute.fullPath} to="../..">
            Relative list
          </Link>
          <button
            onClick={() =>
              navigate({
                to: '/items/$itemId',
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

  return rootRoute.addChildren([listRoute, itemRoute]) as AnyRoute;
}

const context: AppContext = { greeting: 'Hello from context' };

/** A plugin's own rewrite, here a language prefix in front of its paths. */
const languageRewrite: LocationRewrite = {
  input: ({ url }) => {
    url.pathname = url.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
    return url;
  },
  output: ({ url }) => {
    url.pathname = `/en${url.pathname === '/' ? '' : url.pathname}`;
    return url;
  },
};

type Options = { rewrite?: LocationRewrite };

function renderStandalone(initialPath: string, options: Options = {}) {
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({
    routeTree: createToolsRouteTree(),
    history,
    basepath: '/tools',
    context,
    rewrite: options.rewrite,
  });
  render(<RouterProvider router={router} />);
  return {
    pathname: () => history.location.pathname + history.location.search,
    navigate: (to: string) => history.push(to),
  };
}

const catalogRouteRef = createRouteRef();

/** Links out of the page, only rendered in Backstage. */
function LeaveLinks() {
  const catalog = useTanStackRouteRef(catalogRouteRef)!();
  const plainCatalog = useRouteRef(catalogRouteRef)!();
  const navigate = useNavigate();
  return (
    <>
      <Link to={catalog}>TanStack link out</Link>
      <button onClick={() => navigate({ to: catalog })}>Navigate out</button>
      <Link to={plainCatalog}>TanStack link with plain ref</Link>
      <RouterLink href={plainCatalog}>Router link out</RouterLink>
    </>
  );
}

function renderInBackstage(
  initialPath: string,
  options: Options & { mountPath?: string } = {},
) {
  const PageRouter = createTanStackPageRouter({
    standalone: true,
    // Exactly what the standalone app passes, without the basepath
    createRouter: ({ history }) =>
      createRouter({
        routeTree: createToolsRouteTree(() => <LeaveLinks />),
        history,
        context,
        rewrite: options.rewrite,
      }),
  });
  const tools = PageBlueprint.make({
    name: 'tools',
    params: {
      path: options.mountPath ?? '/tools',
      loader: async () => <PageRouter />,
    },
  });
  const catalog = PageBlueprint.make({
    name: 'catalog',
    params: {
      path: '/catalog',
      routeRef: catalogRouteRef,
      loader: async () => <h1>Catalog</h1>,
    },
  });
  const { apis } = renderTestApp({
    extensions: [tools, catalog],
    initialRouteEntries: [initialPath],
  });
  const appHistory = apis.get(coreApis.appHistory)!;
  return {
    pathname: () => {
      const { location } = appHistory.getSnapshot();
      return location.pathname + location.search;
    },
    navigate: (to: string | number) => appHistory.navigate(to as string),
  };
}

const href = (name: string) =>
  screen.getByRole('link', { name }).getAttribute('href');

beforeEach(() => {
  log = [];
});

describe.each([
  ['standalone', renderStandalone],
  ['in Backstage', renderInBackstage],
])('a TanStack app %s', (_mode, renderApp) => {
  it('should render routes with context, params, loaders and search', async () => {
    renderApp('/tools/items/7?tab=history');
    expect(
      await screen.findByRole('heading', { name: 'Item 7' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Hello from context')).toBeInTheDocument();
    expect(screen.getByText('Tab history')).toBeInTheDocument();
  });

  it('should resolve and follow absolute and relative targets', async () => {
    const user = userEvent.setup();
    const app = renderApp('/tools');

    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(href('Absolute item')).toBe('/tools/items/1');
    expect(href('Relative item')).toBe('/tools/items/2');

    await user.click(screen.getByRole('link', { name: 'Absolute item' }));
    expect(
      await screen.findByRole('heading', { name: 'Item 1' }),
    ).toBeInTheDocument();
    // TanStack writes the validated search defaults into the URL
    expect(app.pathname()).toBe('/tools/items/1?tab=details');
    expect(href('History tab')).toBe('/tools/items/1?tab=history');
    expect(href('Absolute list')).toBe('/tools/');
    expect(href('Relative list')).toBe('/tools/');

    await user.click(screen.getByRole('link', { name: 'History tab' }));
    expect(await screen.findByText('Tab history')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next item' }));
    expect(
      await screen.findByRole('heading', { name: 'Item 3' }),
    ).toBeInTheDocument();
    expect(app.pathname()).toBe('/tools/items/3?tab=details');

    await user.click(screen.getByRole('link', { name: 'Relative list' }));
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(log).not.toContain('render not-found');
  });

  it("should compose with the app's own rewrite", async () => {
    renderApp('/tools/en', { rewrite: languageRewrite });
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(href('Absolute item')).toBe('/tools/en/items/1');
  });
});

describe('a TanStack app in Backstage', () => {
  it('should leave the page with useTanStackRouteRef and the routing integration', async () => {
    const user = userEvent.setup();
    const app = renderInBackstage('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();

    expect(href('TanStack link out')).toBe('/catalog');
    expect(href('Router link out')).toBe('/catalog');

    await user.click(screen.getByRole('link', { name: 'TanStack link out' }));
    expect(
      await screen.findByRole('heading', { name: 'Catalog' }),
    ).toBeInTheDocument();
    expect(app.pathname()).toBe('/catalog');
    // The page's router never handled the path outside its mount
    expect(log).not.toContain('render not-found');

    await act(async () => app.navigate(-1));
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Navigate out' }));
    expect(
      await screen.findByRole('heading', { name: 'Catalog' }),
    ).toBeInTheDocument();
  });

  it('should warn about an absolute target that matches no route of the page', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    renderInBackstage('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();

    // A plain route ref is a path within the page, like any absolute target
    expect(href('TanStack link with plain ref')).toBe('/tools/catalog');
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('The target /catalog matches no route'),
    );
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('/items/'));
    warn.mockRestore();
  });

  it('should follow a change of a mount parameter and keep page state', async () => {
    const user = userEvent.setup();
    const app = renderInBackstage('/tools/abc/items/1', {
      mountPath: '/tools/:space',
    });
    expect(
      await screen.findByRole('heading', { name: 'Item 1' }),
    ).toBeInTheDocument();
    expect(href('Absolute list')).toBe('/tools/abc/');
    await user.click(screen.getByRole('button', { name: 'Count 0' }));

    log = [];
    await act(async () => app.navigate('/tools/xyz/items/2'));
    expect(
      await screen.findByRole('heading', { name: 'Item 2' }),
    ).toBeInTheDocument();
    expect(href('Absolute list')).toBe('/tools/xyz/');
    expect(screen.getByRole('button', { name: 'Count 1' })).toBeInTheDocument();
    // Nothing is loaded or rendered against the previous mount
    expect(log.filter(entry => !entry.startsWith('render'))).toEqual([
      'load item 2',
    ]);
    expect(log).not.toContain('render not-found');

    await act(async () => app.navigate(-1));
    expect(
      await screen.findByRole('heading', { name: 'Item 1' }),
    ).toBeInTheDocument();
    expect(href('Absolute list')).toBe('/tools/abc/');
  });
});
