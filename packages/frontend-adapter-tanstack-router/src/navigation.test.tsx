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
import userEvent from '@testing-library/user-event';
import { renderTestApp } from '@backstage/frontend-test-utils';
import {
  createRouteRef,
  createSubRouteRef,
  PageBlueprint,
  useRouteRef,
  useAppNavigate,
  RouterLink,
  coreApis,
} from '@backstage/frontend-plugin-api';
import { useRoutingIntegration } from '@backstage/frontend-plugin-api/routing';

import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import {
  createTanStackPageRouter,
  TanStackPageRouter,
} from './TanStackPageRouter';

it('binds neutral anchors and collection navigation to nested routes', async () => {
  const user = userEvent.setup();
  const otherRef = createRouteRef();
  function Controls() {
    const other = useRouteRef(otherRef)!();
    const navigation = useRoutingIntegration();
    const strictNavigate = useAppNavigate();
    const activate = () =>
      navigation.navigate('../sibling', { state: { source: 'collection' } });
    return (
      <>
        <RouterLink href="../sibling">Relative anchor</RouterLink>
        <RouterLink href={other}>Other page anchor</RouterLink>
        <RouterLink href="https://example.com">External</RouterLink>
        <output aria-label="Collection href">
          {navigation.createHref('../sibling')}
        </output>
        <output aria-label="Pathname">{navigation.pathname}</output>
        <div role="grid">
          <div
            role="row"
            tabIndex={0}
            onClick={activate}
            onKeyDown={event => {
              if (event.key === 'Enter') activate();
            }}
          >
            <span role="gridcell">Collection relative</span>
          </div>
        </div>
        <button
          onClick={() =>
            navigation.navigate('?view=docs#intro', { replace: true })
          }
        >
          Query
        </button>
        <button
          onClick={() => {
            expect(() => strictNavigate('../sibling')).toThrow(
              'App routing requires',
            );
            strictNavigate('/catalog');
          }}
        >
          Strict navigation
        </button>
      </>
    );
  }

  const PageRouter = createTanStackPageRouter({
    createRouter: ({ history, routePaths }) => {
      const root = createRootRoute({ component: Outlet });
      const mount = createRoute({
        getParentRoute: () => root,
        path: routePaths[0],
        component: Outlet,
      });
      const section = createRoute({
        getParentRoute: () => mount,
        path: 'section',
        component: Outlet,
      });
      const item = createRoute({
        getParentRoute: () => section,
        path: 'item',
        component: Controls,
      });
      const sibling = createRoute({
        getParentRoute: () => section,
        path: 'sibling',
        component: Controls,
      });
      return createRouter({
        history,
        routeTree: root.addChildren([
          mount.addChildren([section.addChildren([item, sibling])]),
        ]),
      });
    },
  });
  const page = PageBlueprint.make({
    name: 'tools',
    params: {
      path: '/tools/:name',
      loader: async () => <PageRouter />,
    },
  });
  const other = PageBlueprint.make({
    name: 'other',
    params: {
      path: '/catalog',
      routeRef: otherRef,
      loader: async () => <div>Other page</div>,
    },
  });
  const { apis } = renderTestApp({
    extensions: [page, other],
    initialRouteEntries: ['/tools/alpha/section/item'],
    config: {
      app: { baseUrl: 'https://example.com/base' },
      backend: { baseUrl: 'http://localhost:7007' },
    },
  });
  const appHistory = apis.get(coreApis.appHistory)!;
  expect(
    await screen.findByRole('link', { name: 'Relative anchor' }),
  ).toHaveAttribute('href', '/base/tools/alpha/section/sibling');
  expect(
    screen.getByRole('status', { name: 'Collection href' }),
  ).toHaveTextContent('/base/tools/alpha/section/sibling');
  expect(screen.getByRole('status', { name: 'Pathname' })).toHaveTextContent(
    '/base/tools/alpha/section/item',
  );
  expect(
    screen.getByRole('link', { name: 'Other page anchor' }),
  ).toHaveAttribute('href', '/base/catalog');
  expect(screen.getByRole('link', { name: 'External' })).toHaveAttribute(
    'href',
    'https://example.com',
  );
  await user.click(screen.getByRole('button', { name: 'Query' }));
  expect(appHistory.getSnapshot().location).toMatchObject({
    pathname: '/tools/alpha/section/item',
    search: '?view=docs',
    hash: '#intro',
  });
  await user.click(screen.getByRole('row', { name: 'Collection relative' }));
  expect(appHistory.getSnapshot().location).toMatchObject({
    pathname: '/tools/alpha/section/sibling',
    state: { source: 'collection' },
  });
  await act(async () => appHistory.navigate('/tools/alpha/section/item'));
  await user.click(
    await screen.findByRole('link', { name: 'Relative anchor' }),
  );
  expect(appHistory.getSnapshot().location.pathname).toBe(
    '/tools/alpha/section/sibling',
  );
  await user.click(screen.getByRole('link', { name: 'Other page anchor' }));
  expect(await screen.findByText('Other page')).toBeInTheDocument();
  expect(appHistory.getSnapshot().location.pathname).toBe('/catalog');
  await act(async () => appHistory.navigate('/tools/alpha/section/item'));
  await user.click(
    await screen.findByRole('button', { name: 'Strict navigation' }),
  );
  expect(await screen.findByText('Other page')).toBeInTheDocument();
  expect(appHistory.getSnapshot().location.pathname).toBe('/catalog');
});

it('resolves relative targets and sub route refs from the current location under a splat mount', async () => {
  const user = userEvent.setup();
  const toolsRef = createRouteRef({ params: ['name'] });
  const detailsRef = createSubRouteRef({
    parent: toolsRef,
    path: '/details/:id',
  });
  function Controls() {
    const details = useRouteRef(detailsRef)!;
    const navigation = useRoutingIntegration();
    return (
      <>
        <RouterLink href="./edit">Below</RouterLink>
        <RouterLink href="../sibling">Sibling</RouterLink>
        <RouterLink href={details({ name: 'alpha', id: '42' })}>
          Details
        </RouterLink>
        <output aria-label="Collection href">
          {navigation.createHref('./edit')}
        </output>
        <output aria-label="Pathname">{navigation.pathname}</output>
      </>
    );
  }

  const page = PageBlueprint.make({
    name: 'tools',
    params: {
      path: '/tools/:name',
      routeRef: toolsRef,
      loader: async () => (
        <TanStackPageRouter>
          <Controls />
        </TanStackPageRouter>
      ),
    },
  });
  const { apis } = renderTestApp({
    extensions: [page],
    initialRouteEntries: ['/tools/alpha/section/item'],
  });
  const appHistory = apis.get(coreApis.appHistory)!;

  // The page content is matched by the mount's splat route, so these targets
  // must resolve against the location rather than the route template.
  expect(await screen.findByRole('link', { name: 'Below' })).toHaveAttribute(
    'href',
    '/tools/alpha/section/item/edit',
  );
  expect(screen.getByRole('link', { name: 'Sibling' })).toHaveAttribute(
    'href',
    '/tools/alpha/section/sibling',
  );
  expect(
    screen.getByRole('status', { name: 'Collection href' }),
  ).toHaveTextContent('/tools/alpha/section/item/edit');
  expect(screen.getByRole('status', { name: 'Pathname' })).toHaveTextContent(
    '/tools/alpha/section/item',
  );

  // Sub route refs resolve app-absolute, independent of the in-page router.
  expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute(
    'href',
    '/tools/alpha/details/42',
  );

  await user.click(screen.getByRole('link', { name: 'Below' }));
  expect(appHistory.getSnapshot().location.pathname).toBe(
    '/tools/alpha/section/item/edit',
  );
  expect(await screen.findByRole('link', { name: 'Details' })).toHaveAttribute(
    'href',
    '/tools/alpha/details/42',
  );

  await user.click(screen.getByRole('link', { name: 'Details' }));
  expect(appHistory.getSnapshot().location.pathname).toBe(
    '/tools/alpha/details/42',
  );
  expect(await screen.findByRole('link', { name: 'Sibling' })).toHaveAttribute(
    'href',
    '/tools/alpha/details/sibling',
  );
});
