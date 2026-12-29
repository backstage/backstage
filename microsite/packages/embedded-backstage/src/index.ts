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
import { apps, type AppProps, type EmbeddedAppName } from './apps';

export type { EmbeddedAppName };

/**
 * Renders one of the embedded Backstage apps into `element` and returns a function that
 * removes it again. Called by the microsite, which has no dependency on React 18 itself.
 */
export function mount(
  element: HTMLElement,
  name: EmbeddedAppName,
  props: AppProps = {},
): () => void {
  const App = apps[name];
  if (!App) {
    throw new Error(`Unknown embedded Backstage app '${name}'`);
  }
  const root = createRoot(element);
  root.render(createElement(App, props));
  return () => root.unmount();
}
