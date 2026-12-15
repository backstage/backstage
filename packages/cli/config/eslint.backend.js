/*
 * Copyright 2020 The Backstage Authors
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

/**
 * This config moved to `@backstage/cli-module-lint-eslint`, which is installed
 * through `@backstage/cli-defaults`.
 *
 * @deprecated Use `@backstage/cli-module-lint-eslint/config/factory` instead.
 *   This re-export will be removed in a future release, after at least one
 *   minor release.
 */
const factory = require('@backstage/cli-module-lint-eslint/config/factory');

module.exports = factory.createConfigForRole(undefined, 'node-library');
