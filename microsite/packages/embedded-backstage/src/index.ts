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

import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import EmbeddedBackstageApp from './embedded/EmbeddedBackstageApp';
import { loadFeatures } from './features';
import type { FeatureHandle } from './handles';

export type { FeatureHandle };

export interface MountOptions {
  /** The features of the app, by handle. They are loaded when needed. */
  features: FeatureHandle[];
  /** The page the app opens on, inside of the app. */
  initialPath?: string;
  /** The title of the app, shown in its header. */
  title?: string;
}

/**
 * Renders a Backstage app with the given features into `element` and returns a function that
 * removes it again. This module is the shared runtime: React, the app framework and the
 * styles are loaded once for the page, whatever number of apps it has. Called by the
 * microsite, which has no dependency on React 18 itself.
 */
export async function mount(
  element: HTMLElement,
  { features: handles, initialPath, title = 'Backstage' }: MountOptions,
): Promise<() => void> {
  const features = await loadFeatures(handles);
  const root = createRoot(element);
  root.render(
    createElement(EmbeddedBackstageApp, { title, features, initialPath }),
  );
  return () => root.unmount();
}
