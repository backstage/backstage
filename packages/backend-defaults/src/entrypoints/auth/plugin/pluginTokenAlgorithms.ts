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
