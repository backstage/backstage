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

import { collectTokenClaims } from './tokenClaimsProvider';

describe('collectTokenClaims', () => {
  const userContext = {
    type: 'user' as const,
    userEntityRef: 'user:default/mock',
    ownershipEntityRefs: ['user:default/mock'],
  };

  it('merges claims from all providers and passes them the context', async () => {
    const first = { getClaims: jest.fn(async () => ({ a: 1 })) };
    const second = { getClaims: jest.fn(async () => undefined) };
    const third = { getClaims: jest.fn(async () => ({ b: ['x'] })) };

    await expect(
      collectTokenClaims([first, second, third], userContext),
    ).resolves.toEqual({ a: 1, b: ['x'] });
    expect(first.getClaims).toHaveBeenCalledWith(userContext);
    await expect(collectTokenClaims([], userContext)).resolves.toEqual({});
  });

  it('rejects reserved and conflicting claims', async () => {
    await expect(
      collectTokenClaims(
        [{ getClaims: async () => ({ ent: [] }) }],
        userContext,
      ),
    ).rejects.toThrow("reserved claim 'ent'");
    await expect(
      collectTokenClaims([{ getClaims: async () => ({ obo: 'x' }) }], {
        type: 'plugin',
        pluginId: 'a',
        targetPluginId: 'b',
      }),
    ).rejects.toThrow("reserved claim 'obo'");
    await expect(
      collectTokenClaims(
        [
          { getClaims: async () => ({ a: 1 }) },
          { getClaims: async () => ({ a: 2 }) },
        ],
        userContext,
      ),
    ).rejects.toThrow("'a' was provided by multiple");
  });
});
