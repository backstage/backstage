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

import { AuthenticationError } from '@backstage/errors';
import { importJWK, JWK, SignJWT } from 'jose';
import { IdTokenParams } from './types';

export async function issueIdToken(
  params: IdTokenParams,
  key: JWK,
  issuer: string,
  durationSeconds: number,
): Promise<string> {
  if (!key.alg) {
    throw new AuthenticationError('No algorithm was provided in the key');
  }
  return new SignJWT({ nonce: params.nonce })
    .setProtectedHeader({ alg: key.alg, kid: key.kid, typ: 'JWT' })
    .setIssuer(issuer)
    .setSubject(params.userEntityRef)
    .setAudience(params.clientId)
    .setIssuedAt()
    .setExpirationTime(`${durationSeconds}s`)
    .sign(await importJWK(key));
}
