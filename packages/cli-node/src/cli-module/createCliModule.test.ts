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

import { OpaqueCliModule } from '@internal/cli';
import { createCliModule } from './createCliModule';

describe('createCliModule', () => {
  it('validates and collects run targets', async () => {
    const register = (
      name: string,
      packageCommand: string[],
      twice: boolean = false,
    ) =>
      OpaqueCliModule.toInternal(
        createCliModule({
          packageJson: { name: '@example/repo' },
          init: async reg => {
            reg.addRunTarget(name, { description: 'Test', packageCommand });
            if (twice) {
              reg.addRunTarget(name, { description: 'Test', packageCommand });
            }
          },
        }),
      ).runTargets;

    await expect(register('test', ['package', 'test'])).resolves.toEqual([
      {
        name: 'test',
        options: { description: 'Test', packageCommand: ['package', 'test'] },
      },
    ]);
    await expect(register('test', ['repo', 'test'])).rejects.toThrow(
      'Run target "test" from "@example/repo" must target a package command, got "repo test"',
    );
    await expect(register('test', ['package'])).rejects.toThrow(
      'must target a package command',
    );
    await expect(register('a b', ['package', 'test'])).rejects.toThrow(
      'without whitespace',
    );
    await expect(register('test', ['package', 'test'], true)).rejects.toThrow(
      'Run target "test" is registered more than once by "@example/repo"',
    );
  });

  it('validates the flags of a run target', async () => {
    const register = (flags: unknown) =>
      OpaqueCliModule.toInternal(
        createCliModule({
          packageJson: { name: '@example/repo' },
          init: async reg =>
            reg.addRunTarget('test', {
              description: 'Test',
              packageCommand: ['package', 'test'],
              flags: flags as never,
            }),
        }),
      ).runTargets;

    await expect(register({ since: { type: String } })).rejects.toThrow(
      'reserved flag "--since"',
    );
    await expect(register({ mode: { type: 'string' } })).rejects.toThrow(
      'unsupported type',
    );
    await expect(
      register({ 'max-warnings': { type: Number } }),
    ).rejects.toThrow('camelCase identifiers');
  });
});
