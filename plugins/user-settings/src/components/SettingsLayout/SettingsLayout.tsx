/*
 * Copyright 2022 The Backstage Authors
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

import { ElementType, ReactNode } from 'react';
import { TabProps } from '@material-ui/core/Tab';
import {
  Header,
  Page,
  RoutedTabs,
  useSidebarPinState,
} from '@backstage/core-components';
import {
  attachComponentData,
  useElementFilter,
} from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '../../translation';

/** @public */
export type SettingsLayoutRouteProps = {
  path: string;
  title: string;
  children: JSX.Element;
  tabProps?: TabProps<ElementType, { component?: ElementType }>;
};

export const LAYOUT_DATA_KEY = 'plugin.user-settings.settingsLayout';
export const LAYOUT_ROUTE_DATA_KEY = 'plugin.user-settings.settingsLayoutRoute';

const Route: (props: SettingsLayoutRouteProps) => null = () => null;
attachComponentData(Route, LAYOUT_ROUTE_DATA_KEY, true);

// This causes all mount points that are discovered within this route to use the path of the route itself
attachComponentData(Route, 'core.gatherMountPoints', true);

/** @public */
export type SettingsLayoutProps = {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
};

const SettingsLayoutRoot = (props: SettingsLayoutProps) => {
  const { title, children } = props;
  const { isMobile } = useSidebarPinState();
  const { t } = useTranslationRef(userSettingsTranslationRef);

  const routes = useElementFilter(children, elements =>
    elements
      .selectByComponentData({
        key: LAYOUT_ROUTE_DATA_KEY,
        withStrictError:
          'Child of SettingsLayout must be an SettingsLayout.Route',
      })
      .getElements<SettingsLayoutRouteProps>()
      .map(child => child.props),
  );

  return (
    <Page themeId="home">
      {!isMobile && <Header title={title ?? t('settingsLayout.title')} />}
      <RoutedTabs routes={routes} />
    </Page>
  );
};

attachComponentData(SettingsLayoutRoot, LAYOUT_DATA_KEY, true);

/**
 * @public
 */
export const SettingsLayout: {
  (props: SettingsLayoutProps): JSX.Element;
  Route: (props: SettingsLayoutRouteProps) => null;
} = Object.assign(SettingsLayoutRoot, { Route });
