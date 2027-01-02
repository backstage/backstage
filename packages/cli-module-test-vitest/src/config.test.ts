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
import { mockServices } from '@backstage/backend-test-utils';
import { describe, expect, it } from 'vitest';
import fixture from './__fixtures__/fixture.yaml';

// These tests run with the Vitest configuration of this package, which uses
// createVitestConfig, and check what the configuration gives to tests
describe('createVitestConfig', () => {
  it('lets the Backstage test utilities create mocks with the jest global', () => {
    const logger = mockServices.logger.mock();

    logger.info('hello');

    expect(logger.info).toHaveBeenCalledWith('hello');
  });

  it('rejects jest.mock, which Vitest does not hoist', () => {
    expect(() => jest.mock('node:fs')).toThrow(
      "jest.mock() is not supported in Vitest, use vi.mock() from 'vitest' instead",
    );
  });

  it('loads YAML files', () => {
    expect(fixture).toEqual({ x: { y: 'z' } });
  });
});
