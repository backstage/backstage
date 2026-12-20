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

import { vi } from 'vitest';

function unsupported(name) {
  return () => {
    throw new Error(
      `jest.${name}() is not supported in Vitest, use vi.${name}() from 'vitest' instead`,
    );
  };
}

// The Backstage test utilities create their mocks with the global jest
// object. Vitest has no such global, so it is provided here, based on vi.
globalThis.jest = Object.assign(Object.create(vi), {
  setTimeout: timeout => vi.setConfig({ testTimeout: timeout }),
  // Jest hoists these calls above the imports, but Vitest only hoists calls
  // to vi.mock() and vi.unmock(), so through this object they have no effect
  mock: unsupported('mock'),
  unmock: unsupported('unmock'),
});
