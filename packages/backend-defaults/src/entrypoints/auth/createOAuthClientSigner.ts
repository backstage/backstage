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

import { DatabaseService, LoggerService } from '@backstage/backend-plugin-api';
import { JsonObject } from '@backstage/types';
import { importJWK, SignJWT } from 'jose';
import { randomUUID } from 'node:crypto';
import { DatabaseKeyStore } from './plugin/keys/DatabaseKeyStore';
import { DatabasePluginKeySource } from './plugin/keys/DatabasePluginKeySource';

/**
 * Creates an RS256 signer for a plugin acting as an outbound OAuth client.
 * Create one signer at plugin startup with the client ID from its metadata
 * document. Serve listPublicKeys() at the public jwks_uri in that document.
 * Replicas share public keys through the plugin database. Each replica keeps
 * its private key in memory and rotates it hourly.
 *
 * @public
 */
export async function createOAuthClientSigner(options: {
  database: DatabaseService;
  logger: LoggerService;
  clientId: string;
}): Promise<{
  signClientAssertion(tokenEndpoint: string): Promise<string>;
  listPublicKeys(): Promise<{ keys: JsonObject[] }>;
}> {
  const { database, logger, clientId } = options;
  const store = await DatabaseKeyStore.create({
    database,
    logger,
    oauthClientId: clientId,
  });
  const source = new DatabasePluginKeySource(store, logger, 3600, 'RS256');

  return {
    async signClientAssertion(tokenEndpoint) {
      const key = await source.getPrivateSigningKey();
      return new SignJWT({})
        .setProtectedHeader({ alg: 'RS256', kid: key.kid })
        .setIssuer(clientId)
        .setSubject(clientId)
        .setAudience(tokenEndpoint)
        .setJti(randomUUID())
        .setIssuedAt()
        .setExpirationTime('60s')
        .sign(await importJWK(key));
    },
    async listPublicKeys() {
      // Make the current public key discoverable before the first exchange.
      await source.getPrivateSigningKey();
      const { keys } = await source.listKeys();
      return { keys: keys.map(({ key }) => key) };
    },
  };
}
