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

import { act, screen } from '@testing-library/react';
import {
  renderInTestApp,
  renderTestApp,
  TestApiProvider,
  mockApis,
} from '@backstage/frontend-test-utils';
import {
  useApi,
  createExtension,
  createExtensionInput,
  coreExtensionData,
  ExtensionBoundary,
  AppHistoryApi,
  coreApis,
} from '@backstage/frontend-plugin-api';
import { StrictMode, useState } from 'react';
import {
  Outlet,
  useCanGoBack,
  useLocation,
  useRouter,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import {
  createTanStackPageRouter,
  type CreateTanStackPageRouterOptions,
} from './TanStackPageRouter';
import { TestPageRouter } from './__testUtils__/TestPageRouter';

describe('createTanStackPageRouter', () => {
  it('deduplicates repeated optional static segments', async () => {
    function Probe() {
      return <p>Path: {useLocation().pathname}</p>;
    }
    const routerFactory = jest.fn(
      ({
        history,
        routePaths,
      }: Parameters<CreateTanStackPageRouterOptions['createRouter']>[0]) => {
        const rootRoute = createRootRoute();
        const routeTree = rootRoute.addChildren(
          routePaths.map(path =>
            createRoute({
              getParentRoute: () => rootRoute,
              path: `${path === '/' ? '' : path}/details`,
              component: Probe,
            }),
          ),
        );
        return createRouter({ routeTree, history });
      },
    );
    const PageRouter = createTanStackPageRouter({
      createRouter: routerFactory,
    });
    const { apis } = renderInTestApp(<PageRouter />, {
      mountPath: '/foo?/foo?',
      initialRouteEntries: ['/foo/foo/details'],
    });
    const appHistory = apis.get(coreApis.appHistory)!;
    expect(
      await screen.findByText('Path: /foo/foo/details'),
    ).toBeInTheDocument();
    expect(
      routerFactory.mock.calls.map(([{ routePaths }]) => routePaths),
    ).toEqual([['/foo/foo', '/foo', '/']]);
    for (const pathname of ['/foo/details', '/details']) {
      await act(async () => appHistory.navigate(pathname));
      expect(await screen.findByText(`Path: ${pathname}`)).toBeInTheDocument();
    }
  });

  it('keeps an optional parent scope outside a matched child during navigation', async () => {
    function ParentProbe() {
      const location = useLocation();
      const [count, setCount] = useState(0);
      return (
        <>
          <span>Scoped path: {location.pathname}</span>
          <button onClick={() => setCount(value => value + 1)}>
            Count {count}
          </button>
        </>
      );
    }
    const parent = createExtension({
      name: 'catalog',
      attachTo: { id: 'app/routes', input: 'routes' },
      inputs: {
        children: createExtensionInput([coreExtensionData.reactElement]),
      },
      output: [coreExtensionData.routePath, coreExtensionData.reactElement],
      factory({ node, inputs }) {
        return [
          coreExtensionData.routePath('/catalog/:id?'),
          coreExtensionData.reactElement(
            <ExtensionBoundary node={node}>
              <TestPageRouter>
                <ParentProbe />
                {inputs.children[0].get(coreExtensionData.reactElement)}
              </TestPageRouter>
            </ExtensionBoundary>,
          ),
        ];
      },
    });
    const child = createExtension({
      name: 'edit',
      attachTo: { id: 'test/catalog', input: 'children' },
      output: [coreExtensionData.routePath, coreExtensionData.reactElement],
      factory({ node }) {
        return [
          coreExtensionData.routePath('edit'),
          coreExtensionData.reactElement(
            <ExtensionBoundary node={node}>Edit child</ExtensionBoundary>,
          ),
        ];
      },
    });
    const { apis } = renderTestApp({
      extensions: [parent, child],
      initialRouteEntries: ['/catalog/edit'],
    });
    const appHistory = apis.get(coreApis.appHistory)!;
    expect(await screen.findByText('Edit child')).toBeInTheDocument();
    expect(
      await screen.findByText('Scoped path: /catalog/edit'),
    ).toBeInTheDocument();
    await act(async () =>
      screen.getByRole('button', { name: 'Count 0' }).click(),
    );
    await act(async () => appHistory.navigate('/catalog/foo/edit'));
    expect(
      await screen.findByText('Scoped path: /catalog/foo/edit'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Count 1' })).toBeInTheDocument();
    await act(async () => appHistory.navigate('/catalog/edit'));
    expect(
      await screen.findByText('Scoped path: /catalog/edit'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Count 1' })).toBeInTheDocument();
  });
  it.each([
    ['/', '/deep', '/deep'],
    ['/tools/:id?', '/tools/alpha/details', '/tools/alpha/details'],
    ['/tools/:item-id?', '/tools/alpha/details', '/tools/alpha/details'],
    ['/tools/optional?', '/tools/optional/details', '/tools/optional/details'],
    ['/tools/optional?', '/tools/details', '/tools/details'],
    // Current TanStack Router decodes the parsed location's pathname, so the
    // page sees the decoded form of the encoded app URL.
    ['/touché/a b', '/touch%C3%A9/a%20b/details', '/touché/a b/details'],
  ])(
    'keeps app-absolute locations for mount %s at %s (shown as %s)',
    async (mountPath, initialRoute, expectedPath) => {
      function Probe() {
        const location = useLocation();
        return <p>Path: {location.pathname}</p>;
      }
      renderInTestApp(
        <TestPageRouter>
          <Probe />
        </TestPageRouter>,
        {
          mountPath,
          initialRouteEntries: [initialRoute],
        },
      );
      expect(
        await screen.findByText(`Path: ${expectedPath}`),
      ).toBeInTheDocument();
    },
  );

  it('binds a plugin-owned nested route tree to the page history', async () => {
    const rootRoute = createRootRoute({
      component: () => (
        <>
          <span>Page layout</span>
          <Outlet />
        </>
      ),
    });
    const detailsRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/things/details',
      component: () => <span>Nested details</span>,
    });
    const routeTree = rootRoute.addChildren([detailsRoute]);

    const PageRouter = createTanStackPageRouter({
      createRouter: ({ history }) => createRouter({ routeTree, history }),
    });

    renderInTestApp(<PageRouter />, {
      mountPath: '/things/*',
      initialRouteEntries: ['/things/details'],
    });

    expect(await screen.findByText('Page layout')).toBeInTheDocument();
    expect(await screen.findByText('Nested details')).toBeInTheDocument();
  });

  it('keeps the committed history alive across StrictMode effect replay and disposes it on unmount', async () => {
    const destroySpies: jest.SpyInstance[] = [];
    const PageRouter = createTanStackPageRouter({
      createRouter: ({ history }) => {
        destroySpies.push(jest.spyOn(history, 'destroy'));
        const rootRoute = createRootRoute({
          component: () => (
            <>
              <NavigateFromFramework />
              <Outlet />
            </>
          ),
        });
        const detailsRoute = createRoute({
          getParentRoute: () => rootRoute,
          path: '/things/details',
          component: () => <span>Strict details</span>,
        });
        const indexRoute = createRoute({
          getParentRoute: () => rootRoute,
          path: '/things',
          component: () => null,
        });
        return createRouter({
          routeTree: rootRoute.addChildren([indexRoute, detailsRoute]),
          history,
        });
      },
    });

    function NavigateFromFramework() {
      const appHistory = useApi(coreApis.appHistory);
      return (
        <button
          type="button"
          onClick={() => appHistory.navigate('/things/details')}
        >
          Show details
        </button>
      );
    }

    const rendered = renderInTestApp(
      <StrictMode>
        <PageRouter />
      </StrictMode>,
      {
        mountPath: '/things',
        initialRouteEntries: ['/things'],
      },
    );

    await screen.findByRole('button', { name: 'Show details' });
    const committedDestroy = destroySpies.at(-1)!;
    expect(committedDestroy).not.toHaveBeenCalled();

    act(() => screen.getByRole('button', { name: 'Show details' }).click());
    expect(await screen.findByText('Strict details')).toBeInTheDocument();
    expect(committedDestroy).not.toHaveBeenCalled();

    rendered.unmount();
    await act(async () => Promise.resolve());
    expect(committedDestroy).toHaveBeenCalledTimes(1);
  });
  it('keeps TanStack back availability consistent with a custom host without entry facts', async () => {
    const inner = mockApis.appHistory({ initialLocation: '/tools' });
    let source = inner.getSnapshot();
    let snapshot = { location: source.location };
    const appHistory: AppHistoryApi = {
      getSnapshot() {
        const next = inner.getSnapshot();
        if (next !== source) {
          source = next;
          snapshot = { location: next.location };
        }
        return snapshot;
      },
      subscribe: inner.subscribe,
      navigate: inner.navigate.bind(inner),
      createHref: inner.createHref.bind(inner),
    };
    function Probe() {
      const router = useRouter();
      const canGoBack = useCanGoBack();
      const location = useLocation();
      return (
        <div>
          <span>Location: {location.pathname}</span>
          <span>Hook back: {String(canGoBack)}</span>
          <span>History back: {String(router.history.canGoBack())}</span>
          <button
            type="button"
            onClick={() => router.navigate({ to: '/tools/one' })}
          >
            Next
          </button>
          <button type="button" onClick={() => router.history.back()}>
            Back
          </button>
        </div>
      );
    }
    renderInTestApp(
      <TestApiProvider apis={[[coreApis.appHistory, appHistory]]}>
        <TestPageRouter>
          <Probe />
        </TestPageRouter>
      </TestApiProvider>,
      {
        mountPath: '/tools',
        initialRouteEntries: ['/tools'],
      },
    );
    expect(await screen.findByText('Hook back: false')).toBeInTheDocument();
    await act(async () => screen.getByRole('button', { name: 'Next' }).click());
    expect(await screen.findByText('Location: /tools/one')).toBeInTheDocument();
    expect(screen.getByText('Hook back: false')).toBeInTheDocument();
    expect(screen.getByText('History back: false')).toBeInTheDocument();
    await act(async () => screen.getByRole('button', { name: 'Back' }).click());
    expect(await screen.findByText('Location: /tools')).toBeInTheDocument();
    expect(inner.getSnapshot().location.pathname).toBe('/tools');
  });
});
