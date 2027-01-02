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

import { createContext, useContext, type ReactNode } from 'react';
import {
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { createTanStackPageRouter } from '../TanStackPageRouter';

const TestContent = createContext<ReactNode>(null);

const Router = createTanStackPageRouter({
  createRouter: ({ history, routePaths }) => {
    const rootRoute = createRootRoute();
    function Content() {
      return <>{useContext(TestContent)}</>;
    }
    const routeTree = rootRoute.addChildren(
      routePaths.map(path => {
        if (path === '/') {
          // A `/` mount attaches its routes directly to the root route: a
          // route with the literal path '/' does not match deeper paths in
          // current TanStack Router releases.
          return createRoute({
            getParentRoute: () => rootRoute,
            path: '$',
            component: Content,
          });
        }
        const page = createRoute({
          getParentRoute: () => rootRoute,
          path,
          component: Content,
        });
        return page.addChildren([
          createRoute({ getParentRoute: () => page, path: '$' }),
        ]);
      }),
    );
    return createRouter({ routeTree, history });
  },
});

export function TestPageRouter({ children }: { children?: ReactNode }) {
  return (
    <TestContent.Provider value={children}>
      <Router />
    </TestContent.Provider>
  );
}
