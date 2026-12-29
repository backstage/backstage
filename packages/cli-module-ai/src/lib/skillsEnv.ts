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
 * Tokens that `skills` or `gh` send to the host in `GH_HOST`. `skills` sends
 * `GITHUB_TOKEN` and `GH_TOKEN` to `https://$GH_HOST/api/v3`, and `gh` sends
 * the enterprise tokens to `GH_HOST`.
 */
export const HOST_TOKEN_VARIABLES = [
  'GITHUB_TOKEN',
  'GH_TOKEN',
  'GH_ENTERPRISE_TOKEN',
  'GITHUB_ENTERPRISE_TOKEN',
];

/**
 * Whether tokens must be kept from the invocation's GH_HOST. That host comes
 * from catalog data, so unless it is the host the user set themselves, tokens
 * for other hosts must stay away from it.
 */
export function keepsTokensFromHost(env: Record<string, string>): boolean {
  return Boolean(
    env.GH_HOST &&
      env.GH_HOST.toLowerCase() !== process.env.GH_HOST?.trim().toLowerCase(),
  );
}

export function childEnv(env: Record<string, string>): NodeJS.ProcessEnv {
  const result: NodeJS.ProcessEnv = {
    DISABLE_TELEMETRY: '1',
    ...process.env,
    ...env,
  };
  if (keepsTokensFromHost(env)) {
    for (const name of HOST_TOKEN_VARIABLES) {
      delete result[name];
    }
  }
  return result;
}
