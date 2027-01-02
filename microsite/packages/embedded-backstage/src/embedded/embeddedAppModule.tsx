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
  ApiBlueprint,
  coreApis,
  coreExtensionData,
  createExtension,
  createExtensionInput,
  createFrontendModule,
  useApi,
  useAppLocation,
} from '@backstage/frontend-plugin-api';
import { NavContentBlueprint, type NavContentComponentProps } from '@backstage/plugin-app-react';
import { ButtonLink, Flex, Text } from '@backstage/ui';
import type { ReactNode } from 'react';
import { AppNavBar } from './AppNavBar';
import { createMemoryAppHistory } from './createMemoryAppHistory';

/**
 * Keeps the location of the app in memory. By default a Backstage app owns `window.history`,
 * an embedded app must not change the URL of the page it is embedded in.
 */
const memoryAppHistoryApi = ApiBlueprint.make({
  name: 'app-history',
  params: (defineParams) =>
    defineParams({
      api: coreApis.appHistory,
      deps: { config: coreApis.config },
      // The app starts at `/`, or at the path that `EmbeddedBackstageApp` got.
      factory: ({ config }) =>
        createMemoryAppHistory(config.getOptionalString('embedded.initialPath')),
    }),
});

function EmbeddedLayout({ nav, content }: { nav: ReactNode; content: ReactNode }) {
  const title = useApi(coreApis.config).getOptionalString('app.title') ?? 'Backstage';
  return (
    // `flow-root` keeps the margin of the last element of a page inside of the app.
    <div style={{ minHeight: '20rem', display: 'flow-root' }}>
      <AppNavBar />
      <Flex
        align="center"
        justify="between"
        px="4"
        py="2"
        bg="neutral"
        style={{ borderBottom: '1px solid var(--bui-border-1)' }}
      >
        <Text as="span" weight="bold">
          {title}
        </Text>
        {nav}
      </Flex>
      {content}
    </div>
  );
}

/**
 * Replaces the `app/layout` extension. The default layout has a sidebar with a fixed
 * position that fills the height of the viewport, this one stays within its container.
 */
const embeddedLayout = createExtension({
  name: 'layout',
  attachTo: { id: 'app/root', input: 'children' },
  inputs: {
    nav: createExtensionInput([coreExtensionData.reactElement], { singleton: true }),
    content: createExtensionInput([coreExtensionData.reactElement], { singleton: true }),
  },
  output: [coreExtensionData.reactElement],
  factory: ({ inputs }) => [
    coreExtensionData.reactElement(
      <EmbeddedLayout
        nav={inputs.nav.get(coreExtensionData.reactElement)}
        content={inputs.content.get(coreExtensionData.reactElement)}
      />,
    ),
  ],
});

function EmbeddedNav({ navItems }: NavContentComponentProps) {
  const { pathname } = useAppLocation();
  // The extensions that render the current location. A page with sub-pages is among them for
  // the paths of all its sub-pages.
  const { matches } = useApi(coreApis.routeResolution).resolvePath({ pathname });
  return (
    <nav aria-label="App navigation">
      <Flex gap="1">
        {navItems.rest().map((item) => {
          const active = matches.some((match) => match.node === item.node);
          return (
            <ButtonLink
              key={item.node.spec.id}
              href={item.href}
              size="small"
              variant={active ? 'secondary' : 'tertiary'}
              iconStart={item.icon ?? undefined}
              aria-current={active ? 'page' : undefined}
            >
              {item.title}
            </ButtonLink>
          );
        })}
      </Flex>
    </nav>
  );
}

/** Replaces the sidebar with a row of links to all pages of the app. */
const embeddedNav = NavContentBlueprint.make({
  params: { component: EmbeddedNav },
});

/**
 * Overrides the extensions of the `app` plugin that assume that a Backstage app owns the
 * whole browser window.
 */
export const embeddedAppModule = createFrontendModule({
  pluginId: 'app',
  extensions: [memoryAppHistoryApi, embeddedLayout, embeddedNav],
});
