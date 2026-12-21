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

import {
  assertPluginTokenAlgorithm,
  clearPluginTokenAlgorithmRuntimeSupportCache,
  ensurePluginTokenAlgorithmRuntimeSupport,
} from './pluginTokenAlgorithms';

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

describe('ensurePluginTokenAlgorithmRuntimeSupport', () => {
  afterEach(() => {
    clearPluginTokenAlgorithmRuntimeSupportCache();
  });

  it('accepts algorithms the runtime can generate', async () => {
    await expect(
      ensurePluginTokenAlgorithmRuntimeSupport('ES256'),
    ).resolves.toBeUndefined();
  });

  it('rejects algorithms the runtime cannot generate', async () => {
    const generateKeyPair = jest
      .fn()
      .mockRejectedValue(new Error('algorithm not supported'));

    await expect(
      ensurePluginTokenAlgorithmRuntimeSupport('ML-DSA-65', {
        generateKeyPair,
      }),
    ).rejects.toThrow(
      /backend\.auth\.pluginTokenAlgorithm 'ML-DSA-65' is not supported by this runtime: algorithm not supported/,
    );
  });

  it('only probes each algorithm once per process', async () => {
    const generateKeyPair = jest.fn().mockResolvedValue({
      publicKey: {},
      privateKey: {},
    });

    await ensurePluginTokenAlgorithmRuntimeSupport('ES256', {
      generateKeyPair,
    });
    await ensurePluginTokenAlgorithmRuntimeSupport('ES256', {
      generateKeyPair,
    });

    expect(generateKeyPair).toHaveBeenCalledTimes(1);
  });
});
