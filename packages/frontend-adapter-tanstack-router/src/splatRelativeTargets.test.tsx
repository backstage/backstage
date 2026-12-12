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
import { renderTestApp } from '@backstage/frontend-test-utils';
import {
  PageBlueprint,
  RouterLink,
  coreApis,
} from '@backstage/frontend-plugin-api';
import { Link as BuiLink } from '@backstage/ui';
import { Link, useLocation } from '@tanstack/react-router';
import { TanStackPageRouter } from './TanStackPageRouter';

/**
 * Relative targets in page content rendered by the default
 * `TanStackPageRouter`.
 *
 * The content is opaque to TanStack and is matched by a catch-all route at
 * `<mount>/$`, which TanStack resolves relative targets from. Linking between
 * pages of a plugin's own is done with a route tree of its own, through
 * `createTanStackPageRouter`; this pins down what the catch-all gives content
 * that hasn't declared any routes.
 */
function Probe() {
  const location = useLocation();
  return (
    <div>
      <span data-testid="pathname">{location.pathname}</span>
      <Link to="./edit" data-testid="relative">
        Relative
      </Link>
      <Link to=".." data-testid="up">
        Up
      </Link>
      <Link to="/tools/edit" data-testid="absolute">
        Absolute
      </Link>
      <Link to="./edit" unsafeRelative="path" data-testid="path-relative">
        Path relative
      </Link>
      <BuiLink href="edit" data-testid="bui-relative">
        BUI relative
      </BuiLink>
      <RouterLink href=".." data-testid="router-link-up">
        RouterLink up
      </RouterLink>
    </div>
  );
}

function renderToolsPage(initialPath: string) {
  const page = PageBlueprint.make({
    name: 'tools',
    params: {
      path: '/tools',
      loader: async () => (
        <TanStackPageRouter>
          <Probe />
        </TanStackPageRouter>
      ),
    },
  });
  return renderTestApp({
    extensions: [page],
    initialRouteEntries: [initialPath],
  });
}

const href = (testId: string) =>
  screen.getByTestId(testId).getAttribute('href');

describe('relative targets in the default TanStack page router', () => {
  it.each(['/tools', '/tools/a', '/tools/a/b'])(
    'should resolve targets from the catch-all route at %s',
    async initialPath => {
      renderToolsPage(initialPath);
      expect(await screen.findByTestId('pathname')).toHaveTextContent(
        initialPath,
      );

      // The catch-all route keeps its current match, so a relative target
      // below it resolves to the current location
      expect(href('relative')).toBe(initialPath);
      expect(href('bui-relative')).toBe(initialPath);
      // Going up from the catch-all reaches the page root
      expect(href('up')).toBe('/tools');
      expect(href('router-link-up')).toBe('/tools');
      expect(href('absolute')).toBe('/tools/edit');
      // TanStack's opt-in for resolving from the current location instead
      expect(href('path-relative')).toBe(`${initialPath}/edit`);
    },
  );

  it('should navigate to where the href points', async () => {
    const { apis } = renderToolsPage('/tools/a');
    const appHistory = apis.get(coreApis.appHistory)!;
    await screen.findByTestId('pathname');

    await act(async () => screen.getByTestId('absolute').click());
    expect(appHistory.getSnapshot().location.pathname).toBe('/tools/edit');
    expect(screen.getByTestId('pathname')).toHaveTextContent('/tools/edit');

    await act(async () => screen.getByTestId('router-link-up').click());
    expect(appHistory.getSnapshot().location.pathname).toBe('/tools');
  });
});
