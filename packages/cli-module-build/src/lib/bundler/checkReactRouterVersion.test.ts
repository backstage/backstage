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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { checkReactRouterVersion } from './checkReactRouterVersion';

describe('checkReactRouterVersion', () => {
  const mockDir = createMockDirectory();

  afterEach(() => {
    mockDir.clear();
  });

  // Each case uses its own app directory, since Node caches required files
  function createApp(name: string, installed: Record<string, string>): string {
    mockDir.addContent({
      [name]: {
        'package.json': JSON.stringify({ name }),
        node_modules: Object.fromEntries(
          Object.entries(installed).map(([pkg, version]) => [
            pkg,
            { 'package.json': JSON.stringify({ name: pkg, version }) },
          ]),
        ),
      },
    });
    return mockDir.resolve(name, 'package.json');
  }

  it('accepts stable or missing installs and rejects an installed beta', () => {
    expect(() =>
      checkReactRouterVersion(
        createApp('stable', {
          'react-router': '6.30.2',
          'react-router-dom': '6.30.2',
        }),
      ),
    ).not.toThrow();

    expect(() => checkReactRouterVersion(createApp('none', {}))).not.toThrow();

    expect(() =>
      checkReactRouterVersion(
        createApp('beta', {
          'react-router': '6.30.2',
          'react-router-dom': '6.0.0-beta.0',
        }),
      ),
    ).toThrow(
      'React Router v6 beta is no longer supported, but react-router-dom@6.0.0-beta.0 is installed',
    );
  });
});
