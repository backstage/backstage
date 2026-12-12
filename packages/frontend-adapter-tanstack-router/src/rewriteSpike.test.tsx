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

// SPIKE: mounting a route tree written from `/` through a rewrite, and
// leaving the page with route refs.

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderTestApp } from '@backstage/frontend-test-utils';
import {
  PageBlueprint,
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
  createRootRoute,
  createRoute,
  createRouter,
  useNavigate,
} from '@tanstack/react-router';
import {
  APP_PATH_PREFIX,
  createTanStackPageRouter,
} from './TanStackPageRouter';

const catalogRouteRef = createRouteRef();

/** Exactly what a standalone app would write: routes from `/`, absolute targets. */
function createRouteTree(extraContent?: () => JSX.Element | null) {
  const rootRoute = createRootRoute({ component: Outlet });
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
        {extraContent?.()}
      </>
    ),
  });
  const itemRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/items/$itemId',
    component: function Item() {
      const { itemId } = itemRoute.useParams();
      return (
        <>
          <h1>Item {itemId}</h1>
          <Link to="/">Absolute list</Link>
          <Link from={itemRoute.fullPath} to="../..">
            Relative list
          </Link>
        </>
      );
    },
  });
  return rootRoute.addChildren([listRoute, itemRoute]) as AnyRoute;
}

/** Links out of the page, through a route ref. Only rendered in Backstage. */
function LeaveLinks() {
  const catalog = useRouteRef(catalogRouteRef)!();
  const navigate = useNavigate();
  return (
    <>
      <Link to={catalog}>Route ref as is</Link>
      <Link to={`http://localhost${catalog}`}>Route ref as URL</Link>
      <Link to={`${APP_PATH_PREFIX}${catalog}`}>Route ref with prefix</Link>
      <button onClick={() => navigate({ to: `${APP_PATH_PREFIX}${catalog}` })}>
        Navigate with prefix
      </button>
    </>
  );
}

const ToolsPageRouter = createTanStackPageRouter({
  createRouter: ({ history, rewrite }) =>
    createRouter({
      routeTree: createRouteTree(() => <LeaveLinks />),
      history,
      rewrite,
    }),
});

function renderStandalone(initialPath: string) {
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({
    routeTree: createRouteTree(),
    history,
    basepath: '/tools',
  });
  render(<RouterProvider router={router} />);
  return {
    pathname: () => history.location.pathname,
  };
}

function renderInBackstage(initialPath: string, mountPath = '/tools') {
  const tools = PageBlueprint.make({
    name: 'tools',
    params: { path: mountPath, loader: async () => <ToolsPageRouter /> },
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
    pathname: () => appHistory.getSnapshot().location.pathname,
  };
}

const href = (name: string) =>
  screen.getByRole('link', { name }).getAttribute('href');

describe.each([
  ['standalone', renderStandalone, '/tools/'],
  // The app history drops the trailing slash when it creates hrefs
  ['in Backstage', renderInBackstage, '/tools'],
])('the same route tree %s', (_mode, renderApp, listHref) => {
  it('should resolve absolute and relative targets within the page', async () => {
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
    expect(app.pathname()).toBe('/tools/items/1');
    expect(href('Absolute list')).toBe(listHref);
    expect(href('Relative list')).toBe(listHref);

    await user.click(screen.getByRole('link', { name: 'Relative list' }));
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
  });
});

describe('leaving the page with a route ref', () => {
  it('should produce these hrefs', async () => {
    renderInBackstage('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();

    // Taken as a path within the page
    expect(href('Route ref as is')).toBe('/tools/catalog');
    // Rendered as a plain anchor, which reloads the document
    expect(href('Route ref as URL')).toBe('http://localhost/catalog');
    expect(href('Route ref with prefix')).toBe('/catalog');
  });

  it('should navigate within the app with the prefix', async () => {
    const user = userEvent.setup();
    const app = renderInBackstage('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('link', { name: 'Route ref with prefix' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Catalog' }),
    ).toBeInTheDocument();
    expect(app.pathname()).toBe('/catalog');
  });

  it('should navigate imperatively within the app with the prefix', async () => {
    const user = userEvent.setup();
    const app = renderInBackstage('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Navigate with prefix' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Catalog' }),
    ).toBeInTheDocument();
    expect(app.pathname()).toBe('/catalog');
  });

  it('should not navigate within the app with a URL', async () => {
    const user = userEvent.setup();
    const app = renderInBackstage('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Route ref as URL' }));
    expect(app.pathname()).toBe('/tools');
  });
});

describe('a mount with a parameter', () => {
  it('should keep the current parameter value in hrefs', async () => {
    renderInBackstage('/tools/abc', '/tools/:space');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(href('Absolute item')).toBe('/tools/abc/items/1');
    expect(href('Route ref with prefix')).toBe('/catalog');
  });
});

describe('with the basepath set automatically', () => {
  const AutoBasepathPageRouter = createTanStackPageRouter({
    autoBasepath: 'update',
    // Exactly what a standalone app passes, without a basepath
    createRouter: ({ history }) =>
      createRouter({
        routeTree: createRouteTree(() => <LeaveLinks />),
        history,
      }),
  });

  function renderAuto(initialPath: string, mountPath = '/tools') {
    const tools = PageBlueprint.make({
      name: 'tools',
      params: {
        path: mountPath,
        loader: async () => <AutoBasepathPageRouter />,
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
    return { pathname: () => appHistory.getSnapshot().location.pathname };
  }

  it('should resolve targets within the page like the rewrite', async () => {
    const user = userEvent.setup();
    const app = renderAuto('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(href('Absolute item')).toBe('/tools/items/1');
    expect(href('Relative item')).toBe('/tools/items/2');
    await user.click(screen.getByRole('link', { name: 'Absolute item' }));
    expect(
      await screen.findByRole('heading', { name: 'Item 1' }),
    ).toBeInTheDocument();
    expect(app.pathname()).toBe('/tools/items/1');
  });

  it('should take a route ref as a path within the page', async () => {
    renderAuto('/tools');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(href('Route ref as is')).toBe('/tools/catalog');
    // Without the spike's rewrite, the prefix means nothing to the basepath
    expect(href('Route ref with prefix')).toBe('/tools/~app/catalog');
  });

  it('should use the current parameter value', async () => {
    renderAuto('/tools/abc', '/tools/:space');
    expect(
      await screen.findByRole('heading', { name: 'Items' }),
    ).toBeInTheDocument();
    expect(href('Absolute item')).toBe('/tools/abc/items/1');
  });
});
