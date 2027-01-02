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
  AuthService,
  BackstageCredentials,
} from '@backstage/backend-plugin-api';
import { NotAllowedError } from '@backstage/errors';
import { JsonObject } from '@backstage/types';
import {
  CallToolResult,
  CLIENT_CAPABILITIES_META_KEY,
  ClientCapabilities,
  inputRequired,
  InputRequiredResult,
  ServerContext,
} from '@modelcontextprotocol/server';
import type { Request } from 'express';
import { setTimeout as sleep } from 'node:timers/promises';
import { ActionFilter } from '../config';
import { ApprovalStore } from './ApprovalStore';
import { getTokenClientId } from './getTokenClientId';

// Stays below the default request timeout of 60 seconds in MCP clients
const DECISION_WAIT_MS = 30_000;
const DECISION_POLL_MS = 1_000;

const errorResult = (text: string): CallToolResult => ({
  content: [{ type: 'text', text }],
  isError: true,
});

export type BlockedCall = {
  approval: 'pending' | 'declined';
  result: CallToolResult | InputRequiredResult;
};

export class ToolApprovals {
  readonly filter: ActionFilter;
  private readonly store: ApprovalStore;
  private readonly auth: AuthService;
  private readonly appBaseUrl: string;

  constructor(options: {
    filter: ActionFilter;
    store: ApprovalStore;
    auth: AuthService;
    appBaseUrl: string;
  }) {
    this.filter = options.filter;
    this.store = options.store;
    this.auth = options.auth;
    this.appBaseUrl = options.appBaseUrl;
  }

  /**
   * Returns undefined if the call is approved and must run now. Otherwise
   * returns why it is blocked, and the result to send to the MCP client.
   */
  async check(options: {
    credentials: BackstageCredentials;
    req?: Request;
    serverName: string;
    actionId: string;
    toolName: string;
    input: JsonObject;
    ctx: ServerContext;
  }): Promise<BlockedCall | undefined> {
    const { credentials, req, ctx, ...call } = options;
    const clientId =
      req && this.auth.isPrincipal(credentials, 'user')
        ? getTokenClientId(req)
        : undefined;
    if (!this.auth.isPrincipal(credentials, 'user') || !clientId) {
      throw new NotAllowedError(
        `Tool "${call.toolName}" needs approval by a user, so the MCP client must sign in with OAuth`,
      );
    }

    const resolve = () =>
      this.store.resolve({
        ...call,
        clientId,
        userEntityRef: credentials.principal.userEntityRef,
      });

    const { inputResponses, envelope, signal } = ctx.mcpReq;
    const response = inputResponses?.approval as
      | { action?: string }
      | undefined;
    if (response && response.action !== 'accept') {
      return {
        approval: 'declined',
        result: errorResult('The user did not open the approval page.'),
      };
    }

    let approval = await resolve();

    // Accepting the elicitation only means that the user opened the page, so
    // give them time to decide before answering the retried call.
    const deadline = Date.now() + DECISION_WAIT_MS;
    while (response && approval.status === 'pending' && Date.now() < deadline) {
      await sleep(DECISION_POLL_MS, undefined, { signal });
      approval = await resolve();
    }

    if (approval.status === 'approved') {
      return undefined;
    }
    if (approval.status === 'declined') {
      return {
        approval: 'declined',
        result: errorResult(
          'The user declined this tool call. Do not retry it.',
        ),
      };
    }

    const url = `${this.appBaseUrl}/mcp-actions/approvals/${approval.id}`;
    // The SDK types the envelope as an empty object
    const { [CLIENT_CAPABILITIES_META_KEY]: capabilities } = (envelope ??
      {}) as { [CLIENT_CAPABILITIES_META_KEY]?: ClientCapabilities };
    if (!response && capabilities?.elicitation?.url) {
      return {
        approval: 'pending',
        result: inputRequired({
          inputRequests: {
            approval: inputRequired.elicitUrl({
              message: `Approve the call to ${call.toolName} in Backstage.`,
              url,
            }),
          },
        }),
      };
    }
    return {
      approval: 'pending',
      result: errorResult(
        `This tool call is waiting for approval. Ask the user to open ${url} and approve it, then call the tool again with the same arguments.`,
      ),
    };
  }
}
