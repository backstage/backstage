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
  mockCredentials,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import {
  actionsServiceMock,
  metricsServiceMock,
  tracingServiceMock,
} from '@backstage/backend-test-utils/alpha';
import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';
import { isoCBOR } from '@simplewebauthn/server/helpers';
import { decodeJwt } from 'jose';
import {
  createHash,
  generateKeyPairSync,
  randomBytes,
  sign,
} from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import request from 'supertest';
import { mcpPlugin } from '../plugin';

const CLIENT_ID = 'https://client.example.com/client.json';

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');
const createToken = (sub: string, clientId?: string, typ = 'user') =>
  [
    encode({ typ: `vnd.backstage.${typ}`, alg: 'none' }),
    encode({ sub, client_id: clientId }),
    'signature',
  ].join('.');

const BROWSER = createToken('user:default/ada');
const AGENT = createToken('user:default/ada', CLIENT_ID);

/** A software passkey that answers the WebAuthn options of the server */
function createPasskey({
  origin = 'https://backstage.example.com',
  userVerified = (): boolean => true,
} = {}) {
  const { publicKey, privateKey } = generateKeyPairSync('ec', {
    namedCurve: 'P-256',
  });
  const jwk = publicKey.export({ format: 'jwk' });
  const id = randomBytes(16);
  const publicKeyBytes = isoCBOR.encode(
    new Map<number, number | Uint8Array>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, new Uint8Array(Buffer.from(jwk.x!, 'base64url'))],
      [-3, new Uint8Array(Buffer.from(jwk.y!, 'base64url'))],
    ]) as any,
  );

  return ({ type, options }: { type: string; options: any }) => {
    const register = type === 'register';
    const clientDataJSON = Buffer.from(
      JSON.stringify({
        type: register ? 'webauthn.create' : 'webauthn.get',
        challenge: options.challenge,
        origin,
      }),
    );
    // User present, user verified, and attested data when registering
    const flags = 0x01 + (userVerified() ? 0x04 : 0) + (register ? 0x40 : 0);
    const authData = Buffer.concat([
      createHash('sha256').update('backstage.example.com').digest(),
      Buffer.from([flags]),
      Buffer.alloc(4),
      ...(register
        ? [Buffer.alloc(16), Buffer.from([0, id.length]), id, publicKeyBytes]
        : []),
    ]);
    return {
      id: id.toString('base64url'),
      rawId: id.toString('base64url'),
      type: 'public-key',
      clientExtensionResults: {},
      response: {
        clientDataJSON: clientDataJSON.toString('base64url'),
        ...(register
          ? {
              attestationObject: Buffer.from(
                isoCBOR.encode(
                  new Map<string, any>([
                    ['fmt', 'none'],
                    ['attStmt', new Map()],
                    ['authData', new Uint8Array(authData)],
                  ]) as any,
                ),
              ).toString('base64url'),
            }
          : {
              authenticatorData: authData.toString('base64url'),
              signature: sign(
                'sha256',
                Buffer.concat([
                  authData,
                  createHash('sha256').update(clientDataJSON).digest(),
                ]),
                privateKey,
              ).toString('base64url'),
            }),
      },
    };
  };
}

describe('tool call approval', () => {
  const clients: Client[] = [];
  afterEach(async () => {
    await Promise.all(clients.splice(0).map(client => client.close()));
  });

  const setup = async () => {
    const action = (name: string, destructive: boolean) => ({
      id: `local:${name}`,
      pluginId: 'local',
      name,
      title: name,
      description: name,
      schema: {
        input: { type: 'object' as const },
        output: { type: 'object' as const },
      },
      attributes: { readOnly: !destructive, destructive, idempotent: false },
    });
    const actions = actionsServiceMock.mock({
      list: async () => ({
        actions: [action('deploy', true), action('status', false)],
      }),
      invoke: async () => ({ output: { ok: true } }),
    });
    const audit: object[] = [];
    const auditor = mockServices.auditor.mock({
      createEvent: async ({ eventId, meta }) => {
        const log =
          (outcome: string) => async (options?: { meta?: object }) => {
            if (eventId === 'tool-execution' || eventId === 'tool-approval') {
              audit.push({ eventId, outcome, ...meta, ...options?.meta });
            }
          };
        return { success: log('success'), fail: log('fail') };
      },
    });
    const { server } = await startTestBackend({
      features: [
        mcpPlugin,
        actions.factory,
        auditor.factory,
        metricsServiceMock.mock().factory,
        tracingServiceMock.mock().factory,
        mockServices.httpAuth.mock({
          credentials: async req =>
            mockCredentials.user(
              decodeJwt(req.headers.authorization!.slice('Bearer '.length)).sub,
            ) as any,
        }).factory,
        mockServices.rootConfig.factory({
          data: {
            app: { baseUrl: 'https://backstage.example.com' },
            mcpActions: {
              approvals: { include: [{ attributes: { destructive: true } }] },
            },
          },
        }),
      ],
    });
    const { port } = server.address() as { port: number };

    const connect = async (
      token: string,
      onUrl?: (url: string) => Promise<'accept' | 'decline'>,
    ) => {
      const client = new Client(
        { name: 'test', version: '1.0' },
        {
          versionNegotiation: { mode: { pin: '2026-07-28' } },
          ...(onUrl && { capabilities: { elicitation: { url: {} } } }),
        },
      );
      if (onUrl) {
        client.setRequestHandler('elicitation/create', async ({ params }) => ({
          action: await onUrl((params as { url: string }).url),
        }));
      }
      await client.connect(
        new StreamableHTTPClientTransport(
          new URL(`http://localhost:${port}/api/mcp-actions/v1`),
          { requestInit: { headers: { Authorization: `Bearer ${token}` } } },
        ),
      );
      clients.push(client);
      return client;
    };

    const api = (token: string, path: string, body?: object) => {
      const url = `/api/mcp-actions/approvals/${path}`;
      const req = body
        ? request(server).post(url).send(body)
        : request(server).get(url);
      return req.set('Authorization', `Bearer ${token}`);
    };
    const approve = async (
      id: string,
      passkey: ReturnType<typeof createPasskey>,
    ) => {
      const challenge = await api(BROWSER, `${id}/challenge`, {});
      return api(BROWSER, `${id}/approve`, passkey(challenge.body));
    };

    return { actions, audit, connect, api, approve };
  };

  const deploy = (env: string) => ({
    name: 'local.deploy',
    arguments: { service: 'checkout', env },
  });
  const idFrom = (text: string) =>
    text.match(
      /https:\/\/backstage\.example\.com\/mcp-actions\/approvals\/([\w-]+)/,
    )![1];
  const textOf = (result: any): string => result.content[0].text;

  it('runs a call once after the user approves it through URL elicitation', async () => {
    const { actions, audit, connect, approve } = await setup();
    const passkey = createPasskey();
    const statuses: number[] = [];
    const client = await connect(AGENT, async url => {
      expect(actions.invoke).toHaveBeenCalledTimes(statuses.length);
      statuses.push((await approve(idFrom(url), passkey)).status);
      return 'accept';
    });

    // The first approval registers the passkey, and the second one uses it
    for (const count of [1, 2]) {
      await expect(client.callTool(deploy('prod'))).resolves.toMatchObject({
        structuredContent: { ok: true },
      });
      expect(statuses).toEqual(Array(count).fill(204));
      expect(actions.invoke).toHaveBeenCalledTimes(count);
    }
    expect(actions.invoke).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: 'local:deploy',
        input: { service: 'checkout', env: 'prod' },
      }),
    );
    const execution = { eventId: 'tool-execution', toolName: 'local.deploy' };
    expect(audit).toEqual(
      [true, false].flatMap(passkeyRegistered => [
        { ...execution, outcome: 'fail', approval: 'pending' },
        {
          eventId: 'tool-approval',
          outcome: 'success',
          actionType: 'approve',
          approvalId: expect.any(String),
          toolName: 'local.deploy',
          clientId: CLIENT_ID,
          passkeyRegistered,
        },
        { ...execution, outcome: 'success' },
      ]),
    );
  });

  it('waits for the decision after the user opens the page, but not if they refuse to open it', async () => {
    const { actions, audit, connect, approve } = await setup();

    let approval;
    const client = await connect(AGENT, async url => {
      const calls = actions.list.mock.calls.length;
      approval = (async () => {
        // Approve only after the retried call found the approval pending
        while (actions.list.mock.calls.length === calls) {
          await sleep(10);
        }
        await sleep(200);
        return approve(idFrom(url), createPasskey());
      })();
      return 'accept';
    });
    await expect(client.callTool(deploy('prod'))).resolves.toMatchObject({
      structuredContent: { ok: true },
    });
    await expect(approval).resolves.toMatchObject({ status: 204 });
    expect(actions.invoke).toHaveBeenCalledTimes(1);

    const refusing = await connect(AGENT, async () => 'decline');
    const refused = await refusing.callTool(deploy('staging'));
    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toBe('The user did not open the approval page.');
    expect(actions.invoke).toHaveBeenCalledTimes(1);
    expect(audit.at(-1)).toMatchObject({
      eventId: 'tool-execution',
      outcome: 'fail',
      approval: 'declined',
    });
  });

  it('gives other clients a link, and honors a declined call', async () => {
    const { actions, connect, api, approve } = await setup();
    const client = await connect(AGENT);

    await client.callTool({ name: 'local.status', arguments: {} });
    expect(actions.invoke).toHaveBeenCalledTimes(1);

    const blocked = await client.callTool(deploy('prod'));
    expect(blocked.isError).toBe(true);
    const id = idFrom(textOf(blocked));

    const details = await api(BROWSER, id);
    expect(details.body).toEqual({
      id,
      status: 'pending',
      userEntityRef: 'user:default/ada',
      clientId: CLIENT_ID,
      serverName: 'backstage',
      toolName: 'local.deploy',
      input: { service: 'checkout', env: 'prod' },
    });

    expect((await approve(id, createPasskey())).status).toBe(204);
    const other = await client.callTool(deploy('staging'));
    expect(other.isError).toBe(true);
    expect(actions.invoke).toHaveBeenCalledTimes(1);
    await client.callTool(deploy('prod'));
    expect(actions.invoke).toHaveBeenCalledTimes(2);

    const otherId = idFrom(textOf(other));
    expect((await api(BROWSER, `${otherId}/decline`, {})).status).toBe(204);
    expect(textOf(await client.callTool(deploy('staging')))).toContain(
      'declined',
    );
    expect(actions.invoke).toHaveBeenCalledTimes(2);
  });

  it('does not let the agent, another user, or another passkey approve', async () => {
    const { actions, connect, api, approve } = await setup();
    const client = await connect(AGENT);
    const id = idFrom(textOf(await client.callTool(deploy('prod'))));

    for (const [token, status] of [
      [AGENT, 403],
      [createToken('user:default/ada', undefined, 'limited-user'), 403],
      [createToken('user:default/bob'), 404],
    ] as const) {
      for (const path of ['challenge', 'approve', 'decline']) {
        expect((await api(token, `${id}/${path}`, {})).status).toBe(status);
      }
    }

    const unchallenged = createPasskey()({
      type: 'register',
      options: { challenge: '' },
    });
    expect((await api(BROWSER, `${id}/approve`, unchallenged)).status).toBe(
      403,
    );
    const phished = createPasskey({ origin: 'https://evil.example.com' });
    expect((await approve(id, phished)).status).toBe(403);
    let userVerified = false;
    const passkey = createPasskey({ userVerified: () => userVerified });
    expect((await approve(id, passkey)).status).toBe(403);
    userVerified = true;
    const { body: replaced } = await api(BROWSER, `${id}/challenge`, {});
    await api(BROWSER, `${id}/challenge`, {});
    expect(
      (await api(BROWSER, `${id}/approve`, passkey(replaced))).status,
    ).toBe(403);
    expect(textOf(await client.callTool(deploy('prod')))).toContain(id);

    expect((await approve(id, passkey)).status).toBe(204);
    await client.callTool(deploy('prod'));
    expect(actions.invoke).toHaveBeenCalledTimes(1);

    const nextId = idFrom(textOf(await client.callTool(deploy('prod'))));
    userVerified = false;
    expect((await approve(nextId, passkey)).status).toBe(403);
    expect((await approve(nextId, createPasskey())).status).toBe(403);

    const browserClient = await connect(BROWSER);
    expect(textOf(await browserClient.callTool(deploy('prod')))).toContain(
      'must sign in with OAuth',
    );
    expect(actions.invoke).toHaveBeenCalledTimes(1);
  });
});
