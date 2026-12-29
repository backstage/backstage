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

import catalogPlugin from '@backstage/plugin-catalog/alpha';
import type { ComponentType } from 'react';
import { inMemoryCatalogModule } from './catalog/inMemoryCatalogModule';
import EmbeddedBackstageApp from './embedded/EmbeddedBackstageApp';

/** Props that every embedded app takes. */
export interface AppProps {
  /** The page the app opens on, inside of the app. */
  initialPath?: string;
}

const catalogFeatures = [catalogPlugin, inMemoryCatalogModule];

function CatalogApp({ initialPath = '/catalog' }: AppProps) {
  return (
    <EmbeddedBackstageApp
      title="Backstage"
      features={catalogFeatures}
      initialPath={initialPath}
    />
  );
}

/** The apps that documentation pages can embed, by name. */
export const apps = {
  catalog: CatalogApp,
} satisfies Record<string, ComponentType<AppProps>>;

export type EmbeddedAppName = keyof typeof apps;
