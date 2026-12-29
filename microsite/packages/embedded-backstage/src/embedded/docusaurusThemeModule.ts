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
  appThemeApiRef,
  createExtensionInput,
  createFrontendModule,
  type AppTheme,
  type AppThemeApi,
} from '@backstage/frontend-plugin-api';
import { ThemeBlueprint } from '@backstage/plugin-app-react';
import type { Observable } from '@backstage/types';

type Observer = {
  next?: (themeId: string | undefined) => void;
};

/**
 * An app theme API that follows the `data-theme` attribute of the page, which Docusaurus
 * sets to `light` or `dark`. The default API stores the theme in the `localStorage` of the
 * page, which the embedded apps must not touch.
 */
class DocusaurusAppTheme implements AppThemeApi {
  private activeThemeId: string | undefined;
  private readonly observers = new Set<Observer>();

  constructor(private readonly themes: AppTheme[]) {
    this.activeThemeId = DocusaurusAppTheme.readPageTheme();
    new MutationObserver(() => this.setActiveThemeId(DocusaurusAppTheme.readPageTheme())).observe(
      document.documentElement,
      { attributes: true, attributeFilter: ['data-theme'] },
    );
  }

  private static readPageTheme(): string | undefined {
    const theme = document.documentElement.getAttribute('data-theme');
    return theme === 'dark' || theme === 'light' ? theme : undefined;
  }

  getInstalledThemes(): AppTheme[] {
    return this.themes.slice();
  }

  getActiveThemeId(): string | undefined {
    return this.activeThemeId;
  }

  setActiveThemeId(themeId?: string): void {
    this.activeThemeId = themeId;
    this.observers.forEach(observer => observer.next?.(themeId));
  }

  activeThemeId$(): Observable<string | undefined> {
    const observable = {
      subscribe: (observerOrNext: Observer | ((id?: string) => void)) => {
        const observer: Observer =
          typeof observerOrNext === 'function'
            ? { next: observerOrNext }
            : observerOrNext;
        this.observers.add(observer);
        observer.next?.(this.activeThemeId);
        const subscription = {
          closed: false,
          unsubscribe: () => {
            subscription.closed = true;
            this.observers.delete(observer);
          },
        };
        return subscription;
      },
      [Symbol.observable ?? '@@observable']: () => observable,
    };
    return observable as unknown as Observable<string | undefined>;
  }
}

const docusaurusAppTheme = ApiBlueprint.makeWithOverrides({
  name: 'app-theme',
  inputs: {
    themes: createExtensionInput([ThemeBlueprint.dataRefs.theme], {
      replaces: [{ id: 'app', input: 'themes' }],
    }),
  },
  factory: (originalFactory, { inputs }) =>
    originalFactory(defineParams =>
      defineParams({
        api: appThemeApiRef,
        deps: {},
        factory: () =>
          new DocusaurusAppTheme(
            inputs.themes.map(i => i.get(ThemeBlueprint.dataRefs.theme)),
          ),
      }),
    ),
});

/** Makes the embedded apps follow the light or dark theme of the documentation. */
export const docusaurusThemeModule = createFrontendModule({
  pluginId: 'app',
  extensions: [docusaurusAppTheme],
});
