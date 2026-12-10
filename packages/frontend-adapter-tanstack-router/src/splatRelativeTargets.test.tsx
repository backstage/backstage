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
import { Link, useLocation, useMatch } from '@tanstack/react-router';
import { TanStackPageRouter } from './TanStackPageRouter';

/**
 * Relative targets in page content rendered by the default
 * `TanStackPageRouter`.
 *
 * The content is matched by a splat route at `<mount>/$`, also at the page
 * root, and TanStack resolves relative targets from the matched route rather
 * than from the current URL. These tests pin down how TanStack's documented
 * ways of linking below, beside and above the page behave there, along with
 * the one spelling that silently goes nowhere.
 */
function Probe() {
  const routeFullPath = useMatch({
    strict: false,
    select: (match): string => match.fullPath,
  });
  const location = useLocation();
  return (
    <div>
      <span data-testid="route">{routeFullPath}</span>
      <span data-testid="pathname">{location.pathname}</span>
      {/* The documented way to target a path below the page: fill the splat */}
      <Link to="./$" params={{ _splat: 'edit' }} data-testid="splat">
        Splat
      </Link>
      <Link to="." params={{ _splat: 'edit/more' }} data-testid="splat-dot">
        Splat dot
      </Link>
      {/* An explicit `from` makes a plain relative path resolve from the mount */}
      <Link from="/tools" to="./edit" data-testid="from-mount">
        From mount
      </Link>
      <Link to=".." data-testid="up">
        Up
      </Link>
      {/* Not filling the splat keeps whatever splat is current, so this
          resolves to the current location instead of `edit` below it */}
      <Link to="./edit" data-testid="unfilled-splat">
        Unfilled splat
      </Link>
      {/* TanStack's opt-in for resolving from the current path instead */}
      <Link to="./edit" unsafeRelative="path" data-testid="path-relative">
        Path relative
      </Link>
      {/* Framework controls follow the library's relative semantics */}
      <BuiLink href="edit" data-testid="bui-relative">
        BUI relative
      </BuiLink>
      <BuiLink href="/tools/edit" data-testid="bui-absolute">
        BUI absolute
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
    'should resolve targets from the splat route at %s',
    async initialPath => {
      renderToolsPage(initialPath);
      expect(await screen.findByTestId('route')).toHaveTextContent('/tools/$');
      expect(screen.getByTestId('pathname')).toHaveTextContent(initialPath);

      expect(href('splat')).toBe('/tools/edit');
      expect(href('splat-dot')).toBe('/tools/edit/more');
      expect(href('from-mount')).toBe('/tools/edit');
      expect(href('up')).toBe('/tools');
      expect(href('unfilled-splat')).toBe(initialPath);
      expect(href('path-relative')).toBe(`${initialPath}/edit`);
      expect(href('bui-relative')).toBe(initialPath);
      expect(href('bui-absolute')).toBe('/tools/edit');
      expect(href('router-link-up')).toBe('/tools');
    },
  );

  it('should navigate to where the href points', async () => {
    const { apis } = renderToolsPage('/tools/a');
    const appHistory = apis.get(coreApis.appHistory)!;
    await screen.findByTestId('route');

    await act(async () => screen.getByTestId('splat').click());
    expect(appHistory.getSnapshot().location.pathname).toBe('/tools/edit');
    expect(screen.getByTestId('pathname')).toHaveTextContent('/tools/edit');

    await act(async () => screen.getByTestId('path-relative').click());
    expect(appHistory.getSnapshot().location.pathname).toBe('/tools/edit/edit');

    await act(async () => screen.getByTestId('router-link-up').click());
    expect(appHistory.getSnapshot().location.pathname).toBe('/tools');

    await act(async () => screen.getByTestId('bui-absolute').click());
    expect(appHistory.getSnapshot().location.pathname).toBe('/tools/edit');
  });
});
