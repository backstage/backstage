/*
 * Copyright 2025 The Backstage Authors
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
  PageBlueprint,
  SubPageBlueprint,
  createFrontendPlugin,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/frontend-plugin-api';
import { RiNotification3Line } from '@remixicon/react';
import { notificationsTranslationRef as _notificationsTranslationRef } from './translation';
import { rootRouteRef } from './routes';
import { NotificationsClient, notificationsApiRef } from './api';
import { unreadNotificationsHomeWidget } from './alpha/extensions/unreadNotificationsHomeWidget';

const page = PageBlueprint.make({
  params: {
    path: '/notifications',
    routeRef: rootRouteRef,
    loader: () =>
      import('./components/NotificationsPage').then(m => (
        <m.NfsNotificationsPage />
      )),
  },
});

const settingsPage = SubPageBlueprint.make({
  name: 'settings',
  attachTo: { id: 'page:user-settings', input: 'pages' },
  params: {
    path: 'notifications',
    title: _notificationsTranslationRef('settings.tabTitle'),
    loader: async () => {
      const [m, { Container }] = await Promise.all([
        import('./components/UserNotificationSettingsCard'),
        import('@backstage/ui'),
      ]);
      return (
        <Container>
          <m.UserNotificationSettingsCard />
        </Container>
      );
    },
  },
});

const api = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: notificationsApiRef,
      deps: { discoveryApi: discoveryApiRef, fetchApi: fetchApiRef },
      factory: ({ discoveryApi, fetchApi }) =>
        new NotificationsClient({ discoveryApi, fetchApi }),
    }),
});

/** @alpha */
export default createFrontendPlugin({
  pluginId: 'notifications',
  title: 'Notifications',
  icon: <RiNotification3Line />,
  info: { packageJson: () => import('../package.json') },
  routes: {
    root: rootRouteRef,
  },
  // TODO(Rugvip): Nav item (i.e. NotificationsSidebarItem) currently needs to be installed manually
  extensions: [page, settingsPage, api, unreadNotificationsHomeWidget],
});

/**
 * @alpha
 * @deprecated Import from `@backstage/plugin-notifications` instead.
 */
export const notificationsTranslationRef = _notificationsTranslationRef;
