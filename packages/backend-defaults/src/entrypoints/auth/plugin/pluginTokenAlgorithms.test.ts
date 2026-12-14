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

import { assertPluginTokenAlgorithm } from './pluginTokenAlgorithms';

describe('assertPluginTokenAlgorithm', () => {
  it('returns undefined when no value is provided', () => {
    expect(assertPluginTokenAlgorithm(undefined)).toBeUndefined();
  });

  it('accepts supported algorithms', () => {
    expect(assertPluginTokenAlgorithm('ES256')).toBe('ES256');
    expect(assertPluginTokenAlgorithm('ML-DSA-65')).toBe('ML-DSA-65');
  });

  it('rejects typos and unknown algorithms', () => {
    expect(() => assertPluginTokenAlgorithm('es256')).toThrow(
      /Invalid backend\.auth\.pluginTokenAlgorithm 'es256'/,
    );
    expect(() => assertPluginTokenAlgorithm('ML-DSA65')).toThrow(
      /Invalid backend\.auth\.pluginTokenAlgorithm 'ML-DSA65'/,
    );
  });

  it('uses a custom config path in the error message', () => {
    expect(() =>
      assertPluginTokenAlgorithm(
        'es256',
        'backend.auth.pluginKeyStore.static.keys.algorithm',
      ),
    ).toThrow(
      /Invalid backend\.auth\.pluginKeyStore\.static\.keys\.algorithm 'es256'/,
    );
  });
});
