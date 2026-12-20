/*
 * Copyright 2024 The Backstage Authors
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

try {
  module.exports = require('@backstage/cli-module-test-jest/config/jestRejectNetworkRequests');
} catch (e) {
  // If the module is there but one of its own dependencies is missing, the
  // original error is rethrown, since it names that dependency.
  if (e.code === 'MODULE_NOT_FOUND' && e.requireStack?.[0] === __filename) {
    throw new Error(
      '@backstage/cli-module-test-jest is required to use the jest network request rejection. ' +
        'Please install it as a dependency.',
      { cause: e },
    );
  }
  throw e;
}
