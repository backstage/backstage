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

import { ConfigReader } from '@backstage/config';
import { createApp } from '@backstage/frontend-defaults';
import type { FrontendFeature } from '@backstage/frontend-plugin-api';
import type { JsonObject, JsonValue } from '@backstage/types';
import { useEffect, useState, type JSX } from 'react';
import { SWRConfig } from 'swr';
import { EMBEDDED_APP_ATTRIBUTE, installBackstageUiStyles } from './backstageUiStyles';
import { docusaurusThemeModule } from './docusaurusThemeModule';
import { embeddedAppModule } from './embeddedAppModule';

export interface EmbeddedBackstageAppProps {
  /** The title of the app, shown in its header. */
  title: string;
  /** The plugins and modules of the app. Keep the array stable between renders. */
  features: FrontendFeature[];
  /**
   * Entries for `app.extensions`, the part of the `app-config.yaml` that enables, disables and
   * configures extensions. Keep the array stable between renders.
   */
  extensions?: JsonValue[];
  /**
   * The value of `app.routes.bindings`: external routes of plugins, and the routes that they
   * lead to. Keep the object stable between renders.
   */
  routeBindings?: { [externalRoute: string]: string | false };
  /** The path of the page that the app shows first, `/` by default. */
  initialPath?: string;
  /**
   * More keys for the top of the config, like `organization`. The keys `app`, `backend` and
   * `embedded` are the ones of this component. Keep the object stable between renders.
   */
  config?: JsonObject;
  /**
   * More keys for `app` in the config, like `packages` and `pluginOverrides`. The keys that
   * this component sets win. Keep the object stable between renders.
   */
  appConfig?: JsonObject;
  /**
   * The name of the app in the page, for tests and styles. It is the title by default. An
   * app whose title changes gives a name that stays.
   */
  name?: string;
}

const noExtensions: JsonValue[] = [];

let createdApps = 0;

/**
 * Renders a complete Backstage app, built with the new frontend system, into the place where
 * this component is used. Every instance is an app of its own, with its own extension tree,
 * utility APIs and location.
 *
 * The app only runs in the browser, in Astro it needs the `client:only="react"` directive.
 */
export default function EmbeddedBackstageApp({
  title,
  features,
  extensions = noExtensions,
  routeBindings,
  initialPath,
  config,
  appConfig,
  name,
}: EmbeddedBackstageAppProps) {
  const [root, setRoot] = useState<JSX.Element>();

  useEffect(() => {
    installBackstageUiStyles();
    const app = createApp({
      features: [embeddedAppModule, docusaurusThemeModule, ...features],
      advanced: {
        // There is no app-config.yaml and no backend, the app gets its config from here.
        configLoader: async () => ({
          config: new ConfigReader(
            {
              ...config,
              app: {
                ...appConfig,
                title,
                baseUrl: window.location.origin,
                // Without a sign-in page everybody is a guest. Later entries win, an app can
                // turn the sign-in page on again.
                extensions: [{ 'sign-in-page:app': false }, ...extensions],
                ...(routeBindings && { routes: { bindings: routeBindings } }),
              },
              backend: { baseUrl: window.location.origin },
              embedded: { initialPath },
            },
            // The name of the source of the values, for the messages of the config API.
            'app-config.yaml',
          ),
        }),
      },
    });
    setRoot(
      // The permission hooks of Backstage keep their answers in a cache of SWR, which all
      // apps of a page share. A cache for every app keeps the answers for one viewer away
      // from the next app.
      <SWRConfig key={++createdApps} value={{ provider: () => new Map() }}>
        {app.createRoot()}
      </SWRConfig>,
    );
  }, [title, features, extensions, routeBindings, initialPath, config, appConfig]);

  // `isolation` keeps the z-indexes that are used in the app from leaking into the page.
  return (
    <div {...{ [EMBEDDED_APP_ATTRIBUTE]: name ?? title }} style={{ isolation: 'isolate' }}>
      {root}
    </div>
  );
}
