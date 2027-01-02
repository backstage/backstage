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

import { mockServices, TestDatabases } from '@backstage/backend-test-utils';
import { ApprovalStore } from './ApprovalStore';

jest.setTimeout(60_000);

const databases = TestDatabases.create({ ids: ['POSTGRES_14', 'SQLITE_3'] });

const call = {
  userEntityRef: 'user:default/ada',
  clientId: 'https://client.example.com/client.json',
  serverName: 'backstage',
  actionId: 'local:deploy',
  toolName: 'local.deploy',
  input: { service: 'checkout', env: 'prod' },
};
const passkey = { credentialId: 'credential', publicKey: 'key', counter: 0 };

describe.each(databases.eachSupportedId())('ApprovalStore (%s)', databaseId => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('allows exactly one run per approval, for the same call only', async () => {
    const knex = await databases.init(databaseId);
    const store = await ApprovalStore.create(mockServices.database({ knex }));

    const { id, status } = await store.resolve(call);
    expect(status).toBe('pending');
    await expect(
      store.resolve({ ...call, input: { env: 'prod', service: 'checkout' } }),
    ).resolves.toEqual({ id, status: 'pending' });

    await store.setChallenge(id, 'challenge');
    await store.approve(await store.get(id, call.userEntityRef), passkey);

    for (const other of [
      { ...call, input: { ...call.input, env: 'staging' } },
      { ...call, clientId: 'other' },
      { ...call, userEntityRef: 'user:default/bob' },
      { ...call, actionId: 'local:destroy' },
    ]) {
      await expect(store.resolve(other)).resolves.toMatchObject({
        status: 'pending',
      });
    }

    await expect(store.decline(id)).rejects.toThrow(
      'no longer waiting for approval',
    );
    const results = await Promise.all([1, 2, 3].map(() => store.resolve(call)));
    expect(results.filter(r => r.status === 'approved')).toHaveLength(1);
  });

  it('expires requests and decisions, and rejects late or stale decisions', async () => {
    jest.useFakeTimers({
      now: Date.now(),
      doNotFake: [
        'nextTick',
        'setImmediate',
        'setTimeout',
        'setInterval',
        'clearTimeout',
        'clearInterval',
        'queueMicrotask',
        'performance',
        'hrtime',
      ],
    });
    const knex = await databases.init(databaseId);
    const store = await ApprovalStore.create(mockServices.database({ knex }));

    const first = await store.resolve(call);
    const stale = await store.get(first.id, call.userEntityRef);
    await store.setChallenge(first.id, 'newer challenge');
    await expect(
      store.approve({ ...stale, challenge: 'older challenge' }, passkey),
    ).rejects.toThrow('no longer waiting for approval');
    await expect(store.getPasskey(call.userEntityRef)).resolves.toBeUndefined();

    jest.setSystemTime(Date.now() + 15 * 60 * 1000);
    await expect(store.get(first.id, call.userEntityRef)).rejects.toThrow(
      'does not exist or expired',
    );
    await expect(store.decline(first.id)).rejects.toThrow(
      'no longer waiting for approval',
    );

    const second = await store.resolve(call);
    expect(second.id).not.toBe(first.id);

    const declined = await store.resolve({ ...call, clientId: 'other' });
    await store.setChallenge(declined.id, 'challenge');
    const details = await store.get(declined.id, call.userEntityRef);
    await store.decline(declined.id);
    await expect(store.approve(details, passkey)).rejects.toThrow(
      'no longer waiting for approval',
    );
    await store.setChallenge(second.id, 'challenge');
    await store.approve(
      await store.get(second.id, call.userEntityRef),
      passkey,
    );
    jest.setSystemTime(Date.now() + 5 * 60 * 1000);
    await expect(store.resolve(call)).resolves.toMatchObject({
      status: 'pending',
    });
  });
});
