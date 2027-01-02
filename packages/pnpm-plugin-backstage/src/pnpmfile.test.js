/*
 * Copyright 2027 The Backstage Authors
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

const { updateConfig } = require('../pnpmfile.cjs').hooks;
const backstageExtensions = require('../package-extensions.json');

describe('updateConfig', () => {
  it('adds the package extensions, except for packages that the project extends', () => {
    const {
      'swagger-ui-react@^5.28.0': swaggerUi,
      '@swaggerexpert/json-pointer@^2.0.0': jsonPointer,
      ...otherExtensions
    } = backstageExtensions;
    expect(swaggerUi).toBeDefined();
    expect(jsonPointer).toBeDefined();

    expect(updateConfig({ hoist: false })).toEqual({
      hoist: false,
      packageExtensions: backstageExtensions,
    });

    const projectExtensions = {
      'swagger-ui-react': { dependencies: { 'to-buffer': '1.2.1' } },
      '@swaggerexpert/json-pointer@2': { dependencies: { foo: '1.0.0' } },
      bar: { peerDependencies: { baz: '*' } },
    };
    expect(updateConfig({ packageExtensions: projectExtensions })).toEqual({
      packageExtensions: { ...projectExtensions, ...otherExtensions },
    });
  });
});
