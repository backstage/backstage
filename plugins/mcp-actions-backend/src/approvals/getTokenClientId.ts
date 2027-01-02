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

import { NotAllowedError } from '@backstage/errors';
import { tokenTypes } from '@backstage/plugin-auth-node';
import type { Request } from 'express';
import { decodeJwt, decodeProtectedHeader } from 'jose';

/**
 * Returns the OAuth client that the user token of a request was issued to, or
 * undefined if it was issued to the Backstage app. The auth backend sets the
 * `client_id` claim on every token that it issues to an OAuth client.
 *
 * This only reads the token. The caller must authenticate the request first.
 */
export function getTokenClientId(req: Request): string | undefined {
  const token = req.headers.authorization?.match(/^Bearer[ ]+(\S+)$/i)?.[1];

  // Limited user tokens and on-behalf-of tokens lack the claim even when they
  // derive from the token of an OAuth client, so only full tokens are allowed.
  if (!token || decodeProtectedHeader(token).typ !== tokenTypes.user.typParam) {
    throw new NotAllowedError('A Backstage user token is required');
  }

  const clientId = decodeJwt(token).client_id;
  return clientId === undefined ? undefined : String(clientId);
}
