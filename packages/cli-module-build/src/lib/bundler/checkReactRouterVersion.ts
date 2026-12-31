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

import { createRequire } from 'node:module';

/**
 * Fails if the app has React Router v6 beta installed. The installed version is
 * checked rather than the declared range, since a range can allow both.
 */
export function checkReactRouterVersion(targetPackageJson: string) {
  const appRequire = createRequire(targetPackageJson);
  for (const name of ['react-router', 'react-router-dom']) {
    let version: string | undefined;
    try {
      version = appRequire(`${name}/package.json`).version;
    } catch {
      // Not installed or not resolvable from the app, nothing to check
      continue;
    }
    if (version?.includes('beta')) {
      throw new Error(
        `React Router v6 beta is no longer supported, but ${name}@${version} is installed. ` +
          'Please migrate to React Router v6 stable, see https://backstage.io/docs/tutorials/react-router-stable-migration',
      );
    }
  }
}
