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
  AppRootElementBlueprint,
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { z } from 'zod/v4';
import { AutoLogout } from './components/AutoLogout/AutoLogout';
import { rootRouteRef } from './routes';

export const AuthPage = PageBlueprint.make({
  params: {
    path: '/oauth2',
    routeRef: rootRouteRef,
    loader: () => import('./components/Router').then(m => <m.Router />),
  },
});

const autoLogout = AppRootElementBlueprint.makeWithOverrides({
  name: 'auto-logout',
  disabled: true,
  configSchema: {
    idleTimeoutMinutes: z.number().min(0.5).default(0.5),
    promptBeforeIdleSeconds: z.number().nonnegative().default(10),
    useWorkerTimers: z.boolean().default(true),
    logoutIfDisconnected: z.boolean().default(true),
  },
  factory(originalFactory, { config }) {
    if (config.promptBeforeIdleSeconds >= config.idleTimeoutMinutes * 60) {
      throw new Error(
        'promptBeforeIdleSeconds must be less than the idle timeout in seconds (idleTimeoutMinutes × 60)',
      );
    }
    return originalFactory({ element: <AutoLogout {...config} /> });
  },
});

export default createFrontendPlugin({
  pluginId: 'auth',
  extensions: [AuthPage, autoLogout],
  routes: {
    root: rootRouteRef,
  },
});
