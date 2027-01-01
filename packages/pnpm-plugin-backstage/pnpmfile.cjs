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

// pnpm doesn't install the dependencies of config dependencies, so this file
// can only load files from this package.
const backstageExtensions = require('./package-extensions.json');

// Removes the version range from the key of a package extension
const getPackageName = selector => selector.replace(/(?<=.)@.*$/, '');

module.exports = {
  hooks: {
    updateConfig(config) {
      const projectExtensions = config.packageExtensions ?? {};
      // Packages that the project extends itself are left alone
      const projectPackages =
        Object.keys(projectExtensions).map(getPackageName);

      return {
        ...config,
        packageExtensions: {
          ...projectExtensions,
          ...Object.fromEntries(
            Object.entries(backstageExtensions).filter(
              ([selector]) =>
                !projectPackages.includes(getPackageName(selector)),
            ),
          ),
        },
      };
    },
  },
};
