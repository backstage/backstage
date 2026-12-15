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
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import {
  createTanStackPageRouter,
  TanStackPageContent,
} from '../TanStackPageRouter';

export const TestPageRouter = createTanStackPageRouter({
  createRouter: ({ history, routePaths }) => {
    const rootRoute = createRootRoute();
    const routeTree = rootRoute.addChildren(
      routePaths.map(path => {
        const page = createRoute({
          getParentRoute: () => rootRoute,
          path,
          component: TanStackPageContent,
        });
        return page.addChildren([
          createRoute({ getParentRoute: () => page, path: '$' }),
        ]);
      }),
    );
    return createRouter({ routeTree, history });
  },
});
