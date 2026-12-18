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

import { generateKeyPair } from 'jose';

/**
 * Asymmetric JWS algorithms supported for plugin-to-plugin token signing.
 * Matches algorithms that jose can use with generateKeyPair / importPKCS8.
 */
export const PLUGIN_TOKEN_ALGORITHMS = [
  'ES256',
  'ES384',
  'ES512',
  'RS256',
  'RS384',
  'RS512',
  'PS256',
  'PS384',
  'PS512',
  'EdDSA',
  'Ed25519',
  'ML-DSA-44',
  'ML-DSA-65',
  'ML-DSA-87',
] as const;

export type PluginTokenAlgorithm = (typeof PLUGIN_TOKEN_ALGORITHMS)[number];

const verifiedRuntimeAlgorithms = new Set<PluginTokenAlgorithm>();
const verifyingRuntimeAlgorithms = new Map<
  PluginTokenAlgorithm,
  Promise<void>
>();

export function assertPluginTokenAlgorithm(
  value: string | undefined,
  configPath = 'backend.auth.pluginTokenAlgorithm',
): PluginTokenAlgorithm | undefined {
  if (value === undefined) {
    return undefined;
  }

  if ((PLUGIN_TOKEN_ALGORITHMS as readonly string[]).includes(value)) {
    return value as PluginTokenAlgorithm;
  }

  throw new Error(
    `Invalid ${configPath} '${value}'; expected one of ${PLUGIN_TOKEN_ALGORITHMS.join(
      ', ',
    )}`,
  );
}

/**
 * Ensures the runtime can generate keys for the given algorithm.
 *
 * Name validation alone is not enough for ML-DSA algorithms, which require
 * Node 24+ with a compatible OpenSSL build. Probing once at factory init
 * fails fast instead of waiting for the first outbound plugin token.
 *
 * Results are memoized per process so plugin-scoped auth factories only pay
 * for key generation once per algorithm.
 */
export async function ensurePluginTokenAlgorithmRuntimeSupport(
  algorithm: PluginTokenAlgorithm,
  options?: {
    configPath?: string;
    /** @internal */
    generateKeyPair?: typeof generateKeyPair;
  },
): Promise<void> {
  if (verifiedRuntimeAlgorithms.has(algorithm)) {
    return;
  }

  const configPath = options?.configPath ?? 'backend.auth.pluginTokenAlgorithm';
  const generate = options?.generateKeyPair ?? generateKeyPair;

  let pending = verifyingRuntimeAlgorithms.get(algorithm);
  if (!pending) {
    pending = (async () => {
      try {
        await generate(algorithm);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(
          `${configPath} '${algorithm}' is not supported by this runtime: ${message}`,
        );
      }
      verifiedRuntimeAlgorithms.add(algorithm);
    })().finally(() => {
      verifyingRuntimeAlgorithms.delete(algorithm);
    });
    verifyingRuntimeAlgorithms.set(algorithm, pending);
  }

  await pending;
}

/** @internal */
export function clearPluginTokenAlgorithmRuntimeSupportCache() {
  verifiedRuntimeAlgorithms.clear();
  verifyingRuntimeAlgorithms.clear();
}
