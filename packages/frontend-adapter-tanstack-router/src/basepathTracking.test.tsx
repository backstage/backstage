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

// SPIKE: keeping an automatic basepath in step with a mount parameter.

import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { PageBlueprint, coreApis } from '@backstage/frontend-plugin-api';
import {
  AnyRoute,
  Link,
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  useLocation,
} from '@tanstack/react-router';
import { createTanStackPageRouter } from './TanStackPageRouter';

/** Everything the page rendered or loaded, in order. */
let log: string[] = [];

function createRouteTree() {
  const rootRoute = createRootRoute({
    component: function Layout() {
      const [count, setCount] = useState(0);
      return (
        <>
          <button onClick={() => setCount(c => c + 1)}>Count {count}</button>
          <Outlet />
        </>
      );
    },
    notFoundComponent: function NotFound() {
      const { pathname } = useLocation();
      log.push(`render not-found ${pathname}`);
      return <p>Not found</p>;
    },
  });
  const itemRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/items/$itemId',
    loader: ({ params }) => {
      log.push(`load item ${params.itemId}`);
      return { name: `Item ${params.itemId}` };
    },
    component: function Item() {
      const { name } = itemRoute.useLoaderData();
      const { itemId } = itemRoute.useParams();
      log.push(`render item ${itemId}`);
      return (
        <>
          <h1>{name}</h1>
          <Link to="/items/$itemId" params={{ itemId: 'next' }}>
            Next
          </Link>
        </>
      );
    },
  });
  return rootRoute.addChildren([itemRoute]) as AnyRoute;
}

const href = (name: string) =>
  screen.getByRole('link', { name }).getAttribute('href');

describe.each(['update', 'remount'] as const)(
  'an automatic basepath with %s',
  autoBasepath => {
    const ToolsPageRouter = createTanStackPageRouter({
      autoBasepath,
      createRouter: ({ history }) =>
        createRouter({ routeTree: createRouteTree(), history }),
    });

    function renderTools(initialPath: string) {
      const tools = PageBlueprint.make({
        name: 'tools',
        params: {
          path: '/tools/:space',
          loader: async () => <ToolsPageRouter />,
        },
      });
      const { apis } = renderTestApp({
        extensions: [tools],
        initialRouteEntries: [initialPath],
      });
      return apis.get(coreApis.appHistory)!;
    }

    beforeEach(() => {
      log = [];
    });

    it('should follow a change of the mount parameter', async () => {
      const user = userEvent.setup();
      const appHistory = renderTools('/tools/abc/items/1');
      expect(
        await screen.findByRole('heading', { name: 'Item 1' }),
      ).toBeInTheDocument();
      expect(href('Next')).toBe('/tools/abc/items/next');
      await user.click(screen.getByRole('button', { name: 'Count 0' }));

      log = [];
      await act(async () => appHistory.navigate('/tools/xyz/items/2'));
      expect(
        await screen.findByRole('heading', { name: 'Item 2' }),
      ).toBeInTheDocument();
      expect(href('Next')).toBe('/tools/xyz/items/next');
      const afterMountChange = log;

      log = [];
      await user.click(screen.getByRole('link', { name: 'Next' }));
      expect(
        await screen.findByRole('heading', { name: 'Item next' }),
      ).toBeInTheDocument();
      expect(appHistory.getSnapshot().location.pathname).toBe(
        '/tools/xyz/items/next',
      );

      log = [];
      await act(async () => appHistory.navigate(-1));
      expect(
        await screen.findByRole('heading', { name: 'Item 2' }),
      ).toBeInTheDocument();
      await act(async () => appHistory.navigate(-1));
      expect(
        await screen.findByRole('heading', { name: 'Item 1' }),
      ).toBeInTheDocument();
      expect(href('Next')).toBe('/tools/abc/items/next');
      const afterBack = log;

      // Nothing is loaded or rendered against a stale basepath
      expect(afterMountChange).toEqual(['load item 2', 'render item 2']);
      expect(afterBack.filter(e => !e.startsWith('render item'))).toEqual([
        'load item 2',
        'load item 1',
      ]);
      // Updating keeps state across the mount change, remounting resets it
      expect(screen.getByRole('button', { name: /Count/ })).toHaveTextContent(
        autoBasepath === 'update' ? 'Count 1' : 'Count 0',
      );
    });
  },
);
