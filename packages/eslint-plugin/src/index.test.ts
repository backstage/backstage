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

import plugin from '../index';

describe('@backstage/eslint-plugin', () => {
  it('provides the recommended rules as a flat config', () => {
    const configs = plugin.configs as Record<
      string,
      { plugins?: Record<string, unknown>; rules: Record<string, unknown> }
    >;
    const flat = configs['flat/recommended'];

    expect(flat.plugins).toEqual({ '@backstage': plugin });
    expect(flat.rules).toEqual(configs.recommended.rules);
    for (const id of Object.keys(flat.rules)) {
      expect(id).toMatch(/^@backstage\//);
      expect(plugin.rules).toHaveProperty([id.replace('@backstage/', '')]);
    }
  });
});
