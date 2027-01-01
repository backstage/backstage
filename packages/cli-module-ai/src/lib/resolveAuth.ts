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

import { CliAuth } from '@backstage/cli-node';
import { isError, ResponseError } from '@backstage/errors';
import { errorMessage } from './errorMessage';

/**
 * Errors that mean the instance or the network is broken, not that the login
 * is missing: server responses and failed or timed-out requests. A rejected
 * token (400/401/403 from the token endpoint, such as an expired or revoked
 * refresh token) is not in this class: logging in again can fix it.
 */
function isTransportError(error: unknown): boolean {
  if (error instanceof ResponseError) {
    return ![400, 401, 403].includes(error.response.status);
  }
  return (
    isError(error) &&
    (error instanceof TypeError ||
      error.name === 'TimeoutError' ||
      error.name === 'AbortError')
  );
}

export async function resolveAuth(instanceFlag?: string): Promise<{
  baseUrl: string;
  accessToken: string;
}> {
  try {
    const auth = await CliAuth.create({ instanceName: instanceFlag });
    const accessToken = await auth.getAccessToken();
    return { baseUrl: auth.getBaseUrl(), accessToken };
  } catch (error) {
    if (isTransportError(error)) {
      throw error;
    }
    throw new Error(
      `Not logged in to Backstage: ${errorMessage(
        error,
      )}. Run "backstage-cli auth login".`,
    );
  }
}
