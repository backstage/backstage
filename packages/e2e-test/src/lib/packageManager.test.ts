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

import { getPackageManager } from './packageManager';

describe('getPackageManager', () => {
  it.each(['yarn', 'pnpm'])('should build %s commands', name => {
    const pm = getPackageManager(name);
    expect(pm.name).toBe(name);
    expect(pm.createAppArgs()).toEqual(['--package-manager', name]);
    expect(pm.install()).toEqual([name, 'install']);
  });

  it('should reject unknown package managers', () => {
    expect(() => getPackageManager('npm')).toThrow(
      "Unsupported package manager 'npm', expected 'yarn' or 'pnpm'",
    );
  });
});
