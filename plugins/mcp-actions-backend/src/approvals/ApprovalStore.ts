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
  DatabaseService,
  resolvePackagePath,
} from '@backstage/backend-plugin-api';
import { ConflictError, NotFoundError } from '@backstage/errors';
import { JsonObject } from '@backstage/types';
import stableStringify from 'fast-json-stable-stringify';
import { Knex } from 'knex';
import { createHash, randomUUID } from 'node:crypto';

const PENDING_TTL_MS = 15 * 60 * 1000;
const DECISION_TTL_MS = 5 * 60 * 1000;

type ApprovalStatus = 'pending' | 'approved' | 'declined';

type ApprovalRow = {
  id: string;
  user_entity_ref: string;
  client_id: string;
  server_name: string;
  tool_name: string;
  input: string;
  call_hash: string;
  status: ApprovalStatus;
  challenge: string | null;
  expires_at: Date;
};

type PasskeyRow = {
  user_entity_ref: string;
  credential_id: string;
  public_key: string;
  counter: number | string;
};

export type ToolCall = {
  userEntityRef: string;
  clientId: string;
  serverName: string;
  actionId: string;
  toolName: string;
  input: JsonObject;
};

export type Approval = Omit<ToolCall, 'actionId'> & {
  id: string;
  status: ApprovalStatus;
  challenge?: string;
};

export type Passkey = {
  credentialId: string;
  publicKey: string;
  counter: number;
};

export class ApprovalStore {
  static async create(database: DatabaseService): Promise<ApprovalStore> {
    const client = await database.getClient();
    if (!database.migrations?.skip) {
      await client.migrate.latest({
        directory: resolvePackagePath(import.meta.url, 'migrations'),
      });
    }
    return new ApprovalStore(client);
  }

  private readonly db: Knex;

  private constructor(db: Knex) {
    this.db = db;
  }

  /**
   * Resolves the approval for a tool call, creating a pending one if needed.
   * An approved result is used up by this call, and never returned again.
   */
  async resolve(
    call: ToolCall,
  ): Promise<{ id: string; status: ApprovalStatus }> {
    const now = Date.now();
    const callHash = createHash('sha256')
      .update(
        stableStringify([
          call.userEntityRef,
          call.clientId,
          call.actionId,
          call.input,
        ]),
      )
      .digest('hex');

    await this.db<ApprovalRow>('tool_approvals')
      .where('expires_at', '<=', new Date(now))
      .delete();

    const rows = await this.db<ApprovalRow>('tool_approvals')
      .where({ call_hash: callHash })
      .select('id', 'status');

    for (const row of rows.filter(r => r.status === 'approved')) {
      // Only one of several concurrent calls can delete the row
      const used = await this.db<ApprovalRow>('tool_approvals')
        .where({ id: row.id, status: 'approved' })
        .delete();
      if (used) {
        return row;
      }
    }

    const undecided =
      rows.find(r => r.status === 'declined') ??
      rows.find(r => r.status === 'pending');
    if (undecided) {
      return undecided;
    }

    const id = randomUUID();
    await this.db<ApprovalRow>('tool_approvals').insert({
      id,
      user_entity_ref: call.userEntityRef,
      client_id: call.clientId,
      server_name: call.serverName,
      tool_name: call.toolName,
      input: JSON.stringify(call.input),
      call_hash: callHash,
      status: 'pending',
      expires_at: new Date(now + PENDING_TTL_MS),
    });
    return { id, status: 'pending' };
  }

  async get(id: string, userEntityRef: string): Promise<Approval> {
    const row = await this.db<ApprovalRow>('tool_approvals')
      .where({ id, user_entity_ref: userEntityRef })
      .where('expires_at', '>', new Date())
      .first();
    if (!row) {
      throw new NotFoundError(
        'This approval request does not exist or expired',
      );
    }
    return {
      id: row.id,
      userEntityRef: row.user_entity_ref,
      clientId: row.client_id,
      serverName: row.server_name,
      toolName: row.tool_name,
      input: JSON.parse(row.input),
      status: row.status,
      challenge: row.challenge ?? undefined,
    };
  }

  async setChallenge(id: string, challenge: string): Promise<void> {
    await this.db<ApprovalRow>('tool_approvals')
      .where({ id })
      .update({ challenge });
  }

  async decline(id: string): Promise<void> {
    await this.#decide(this.db, { id }, 'declined');
  }

  /**
   * Approves a call and stores the state of the passkey that approved it.
   */
  async approve(approval: Approval, passkey: Passkey): Promise<void> {
    await this.db.transaction(async tx => {
      await this.#decide(
        tx,
        { id: approval.id, challenge: approval.challenge },
        'approved',
      );

      const updated = await tx<PasskeyRow>('passkeys')
        .where({
          user_entity_ref: approval.userEntityRef,
          credential_id: passkey.credentialId,
        })
        .update({ counter: passkey.counter });
      if (!updated) {
        // The primary key rejects a second passkey for the same user
        await tx<PasskeyRow>('passkeys').insert({
          user_entity_ref: approval.userEntityRef,
          credential_id: passkey.credentialId,
          public_key: passkey.publicKey,
          counter: passkey.counter,
        });
      }
    });
  }

  async getPasskey(userEntityRef: string): Promise<Passkey | undefined> {
    const row = await this.db<PasskeyRow>('passkeys')
      .where({ user_entity_ref: userEntityRef })
      .first();
    return (
      row && {
        credentialId: row.credential_id,
        publicKey: row.public_key,
        counter: Number(row.counter),
      }
    );
  }

  async #decide(
    db: Knex,
    match: Partial<ApprovalRow>,
    status: ApprovalStatus,
  ): Promise<void> {
    const now = Date.now();
    const updated = await db<ApprovalRow>('tool_approvals')
      .where({ ...match, status: 'pending' })
      .where('expires_at', '>', new Date(now))
      .update({ status, expires_at: new Date(now + DECISION_TTL_MS) });
    if (!updated) {
      throw new ConflictError(
        'This tool call is no longer waiting for approval',
      );
    }
  }
}
