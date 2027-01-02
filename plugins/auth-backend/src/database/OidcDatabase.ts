/*
 * Copyright 2025 The Backstage Authors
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
import { Knex } from 'knex';
import { DateTime } from 'luxon';
import { AuthDatabase } from './AuthDatabase';

function toDate(value?: Date | string | number): Date | undefined {
  if (!value) {
    return undefined;
  }

  return typeof value === 'string' || typeof value === 'number'
    ? new Date(value)
    : value;
}
type OAuthAuthorizationSessionRow = {
  id: string;
  client_id: string;
  user_entity_ref: string | null;
  redirect_uri: string;
  scope: string | null;
  state: string | null;
  response_type: string;
  code_challenge: string | null;
  code_challenge_method: string | null;
  nonce: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  expires_at: Date | string;
};

type OidcAuthorizationCodeRow = {
  code: string;
  session_id: string;
  expires_at: Date | string;
  used: boolean;
};

export type AuthorizationSession = {
  id: string;
  clientId: string;
  userEntityRef?: string;
  redirectUri: string;
  scope?: string;
  state?: string;
  responseType: string;
  codeChallenge?: string;
  codeChallengeMethod?: string;
  nonce?: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  expiresAt: Date;
};

export type ConsentRequest = {
  id: string;
  sessionId: string;
  expiresAt: Date;
};

export type AuthorizationCode = {
  code: string;
  sessionId: string;
  expiresAt: Date;
  used: boolean;
};

export type AccessToken = {
  tokenId: string;
  sessionId: string;
  expiresAt: Date;
};

/**
 * This class provides database operations for OpenID Connect (OIDC) authentication flows.
 * It manages authorization sessions and codes in the database.
 */
export class OidcDatabase {
  private constructor(private readonly db: Knex) {}

  static async create(options: { database: AuthDatabase }) {
    const client = await options.database.get();
    return new OidcDatabase(client);
  }

  async createAuthorizationSession(
    session: Omit<AuthorizationSession, 'status'>,
  ) {
    await this.db<OAuthAuthorizationSessionRow>(
      'oauth_authorization_sessions',
    ).insert({
      id: session.id,
      client_id: session.clientId,
      user_entity_ref: session.userEntityRef,
      redirect_uri: session.redirectUri,
      scope: session.scope,
      state: session.state,
      response_type: session.responseType,
      code_challenge: session.codeChallenge,
      code_challenge_method: session.codeChallengeMethod,
      nonce: session.nonce,
      status: 'pending',
      expires_at: session.expiresAt,
    });

    return {
      ...session,
      status: 'pending',
    };
  }

  async resolveAuthorizationSession(session: {
    id: string;
    userEntityRef: string;
    status: 'approved' | 'rejected';
  }): Promise<boolean> {
    const updatedRows = await this.db<OAuthAuthorizationSessionRow>(
      'oauth_authorization_sessions',
    )
      .where('id', session.id)
      .where('status', 'pending')
      .update({
        user_entity_ref: session.userEntityRef,
        status: session.status,
      });

    return updatedRows === 1;
  }

  async getAuthorizationSession({ id }: { id: string }) {
    const session = await this.db<OAuthAuthorizationSessionRow>(
      'oauth_authorization_sessions',
    )
      .where('id', id)
      .first();

    if (!session) {
      return null;
    }

    return this.rowToAuthorizationSession(session) as AuthorizationSession;
  }

  async createAuthorizationCode(
    authorizationCode: Omit<AuthorizationCode, 'used'>,
  ) {
    await this.db<OidcAuthorizationCodeRow>('oidc_authorization_codes').insert({
      code: authorizationCode.code,
      session_id: authorizationCode.sessionId,
      expires_at: authorizationCode.expiresAt,
      used: false,
    });

    return {
      ...authorizationCode,
      used: false,
    };
  }

  async getAuthorizationCode({ code }: { code: string }) {
    const authCode = await this.db<OidcAuthorizationCodeRow>(
      'oidc_authorization_codes',
    )
      .where('code', code)
      .first();

    if (!authCode) {
      return null;
    }

    return this.rowToAuthorizationCode(authCode) as AuthorizationCode;
  }

  async consumeAuthorizationCode({ code }: { code: string }): Promise<boolean> {
    const updatedRows = await this.db<OidcAuthorizationCodeRow>(
      'oidc_authorization_codes',
    )
      .where('code', code)
      .where('used', false)
      .update({ used: true });

    return updatedRows === 1;
  }

  /**
   * Cleanup expired authorization sessions, along with their authorization
   * codes, which are deleted by the foreign key.
   *
   * A code can outlive its session by a few minutes, and needs the session in
   * order to be exchanged, so sessions are kept for an hour after they expire.
   */
  async cleanupExpiredAuthorizationSessions(): Promise<number> {
    const threshold = DateTime.utc().minus({ hours: 1 }).toJSDate();

    return await this.db<OAuthAuthorizationSessionRow>(
      'oauth_authorization_sessions',
    )
      .where('expires_at', '<', threshold)
      .delete();
  }

  private rowToAuthorizationSession(
    row: OAuthAuthorizationSessionRow,
  ): Partial<AuthorizationSession> {
    return {
      id: row.id,
      clientId: row.client_id,
      userEntityRef: row.user_entity_ref ?? undefined,
      redirectUri: row.redirect_uri,
      scope: row.scope ?? undefined,
      state: row.state ?? undefined,
      responseType: row.response_type,
      codeChallenge: row.code_challenge ?? undefined,
      codeChallengeMethod: row.code_challenge_method ?? undefined,
      nonce: row.nonce ?? undefined,
      status: row.status,
      expiresAt: toDate(row.expires_at),
    };
  }

  private rowToAuthorizationCode(
    row: OidcAuthorizationCodeRow,
  ): Partial<AuthorizationCode> {
    return {
      code: row.code,
      sessionId: row.session_id,
      expiresAt: toDate(row.expires_at),
      used: Boolean(row.used),
    };
  }
}
