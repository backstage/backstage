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

import { matchPath } from '@internal/frontend';
import {
  ExtensionBoundary,
  type AppNode,
  coreApis,
} from '@backstage/frontend-plugin-api';

import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { mockApis, TestApiProvider } from '@backstage/frontend-test-utils';
import { createTanStackPageRouter } from './TanStackPageRouter';
import { TestPageRouter } from './__testUtils__/TestPageRouter';

const mockRouteNode = {
  spec: { id: 'test', plugin: { pluginId: 'test' } },
} as AppNode;

function renderWithContext(
  children: ReactNode,
  options: { appHistory?: boolean; mount?: boolean } = {},
) {
  let tree = <>{children}</>;
  if (options.mount) {
    tree = (
      <TestApiProvider
        apis={[
          mockApis.routeResolution.mock({
            resolvePath: ({ pathname }) => ({
              matches: [
                {
                  params: matchPath('/old/:id', pathname, false)?.params ?? {},
                  contributesPath: true,
                  basePath: '/old/alpha',
                  routePattern: '/old/:id',
                  node: mockRouteNode,
                },
              ],
            }),
          }),
        ]}
      >
        {tree}
      </TestApiProvider>
    );
  }
  if (options.appHistory) {
    tree = (
      <TestApiProvider
        apis={[
          [
            coreApis.appHistory,
            mockApis.appHistory({ initialLocation: '/old/alpha' }),
          ],
        ]}
      >
        {tree}
      </TestApiProvider>
    );
  }
  return render(
    <ExtensionBoundary node={mockRouteNode}>{tree}</ExtensionBoundary>,
  );
}

describe('createTanStackPageRouter outside a page', () => {
  it.each([
    // A dual-mode package's own unit tests, and an old frontend system app.
    ['with neither a mount nor an app history', {}],
    // Content rendered outside any page in a new frontend system app.
    ['with an app history but no mount', { appHistory: true }],
    // The symmetric half: something published a mount, but the framework is
    // not the routing authority here and there is no location to project.
    ['with a mount but no app history', { mount: true }],
  ])('renders nothing %s', (_name, options) => {
    const createRouter = jest.fn();
    const PageRouter = createTanStackPageRouter({ createRouter });
    const { container } = renderWithContext(<PageRouter />, options);

    expect(createRouter).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without an app provider', () => {
    const { container } = render(<TestPageRouter />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the route tree with both a mount and an app history', async () => {
    renderWithContext(<TestPageRouter>Page content</TestPageRouter>, {
      mount: true,
      appHistory: true,
    });
    expect(await screen.findByText('Page content')).toBeInTheDocument();
  });
});
