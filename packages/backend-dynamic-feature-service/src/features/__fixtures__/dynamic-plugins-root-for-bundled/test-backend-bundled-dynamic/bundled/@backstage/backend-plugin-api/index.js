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
'use strict';

// Proxy that simulates a bundled copy of @backstage/backend-plugin-api.
// Re-exports everything from the real workspace package, but provides a
// local resolvePackagePath so that require.resolve() runs from THIS
// file's context (mod.path inside node_modules/@backstage/backend-plugin-api).

const nodePath = require('node:path');
// Resolve from outside __fixtures__ to skip both the proxy and the decoy.
const real = require(require.resolve('@backstage/backend-plugin-api', {
  paths: [nodePath.resolve(module.path, '../../../../../..')],
}));

function resolvePackagePath(name) {
  const args = Array.prototype.slice.call(arguments, 1);
  const pkgJson = require.resolve(`${name}/package.json`);
  return nodePath.resolve.apply(
    nodePath,
    [nodePath.dirname(pkgJson)].concat(args),
  );
}

module.exports = Object.assign({}, real, {
  resolvePackagePath: resolvePackagePath,
});
