/*
 * Copyright 2024 The Backstage Authors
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

import { CatalogAuthResolverContext } from './CatalogAuthResolverContext';
import { mockServices } from '@backstage/backend-test-utils';
import { TokenIssuer } from '../../identity/types';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { NotFoundError } from '@backstage/errors';
import { UserInfoDatabase } from '../../database/UserInfoDatabase';

describe('CatalogAuthResolverContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const catalog = catalogServiceMock();
  jest.spyOn(catalog, 'getEntities');

  const mockUserInfo = {
    addUserInfo: jest.fn().mockResolvedValue(undefined),
    getUserInfo: jest.fn().mockResolvedValue({
      claims: {
        sub: 'user:default/user',
        ent: ['user:default/user'],
      },
    }),
  } as unknown as jest.Mocked<UserInfoDatabase>;

  it('adds kind to filter when missing', async () => {
    const auth = mockServices.auth();
    const context = CatalogAuthResolverContext.create({
      logger: mockServices.logger.mock(),
      catalog,
      tokenIssuer: {} as TokenIssuer,
      auth,
      userInfo: mockUserInfo,
    });

    await expect(
      context.findCatalogUser({
        filter: [{}, { kind: 'group' }, { KIND: 'USER' }],
      }),
    ).rejects.toThrow(NotFoundError);
    expect(catalog.getEntities).toHaveBeenCalledWith(
      {
        filter: [{ kind: 'user' }, { kind: 'group' }, { KIND: 'USER' }],
      },
      { credentials: await auth.getOwnServiceCredentials() },
    );
  });

  it('issues tokens and stores user info with a canonical subject', async () => {
    const tokenIssuer = {
      issueToken: jest.fn().mockResolvedValue({ token: 'token' }),
      listPublicKeys: jest.fn(),
    } as unknown as jest.Mocked<TokenIssuer>;
    const context = CatalogAuthResolverContext.create({
      logger: mockServices.logger.mock(),
      catalog,
      tokenIssuer,
      auth: mockServices.auth(),
      userInfo: mockUserInfo,
    });

    await expect(
      context.issueToken({
        claims: { sub: 'User:Default/Jane.Doe', custom: 'Value' },
      }),
    ).resolves.toEqual({ token: 'token' });

    // Additional claims passed through the deprecated claims parameter are
    // only included in the issued token and the user info
    expect(tokenIssuer.issueToken).toHaveBeenCalledWith({
      sub: 'user:default/jane.doe',
      ent: ['user:default/jane.doe'],
      tokenClaims: {},
      tokenOnlyClaims: { custom: 'Value' },
    });
    expect(mockUserInfo.addUserInfo).toHaveBeenCalledWith({
      claims: {
        sub: 'user:default/jane.doe',
        ent: ['user:default/jane.doe'],
        custom: 'Value',
      },
    });

    // Explicit ownership claims are canonicalized and deduplicated
    await context.issueToken({
      claims: {
        sub: 'user:default/Jane.Doe',
        ent: [
          'User:default/Jane.Doe',
          'group:default/Team',
          'Group:Default/team',
        ],
      },
    });
    expect(tokenIssuer.issueToken).toHaveBeenLastCalledWith({
      sub: 'user:default/jane.doe',
      ent: ['user:default/jane.doe', 'group:default/team'],
      tokenClaims: {},
      tokenOnlyClaims: {},
    });
  });

  it('separates token claims from user info', async () => {
    const tokenIssuer = {
      issueToken: jest.fn().mockResolvedValue({ token: 'token' }),
      listPublicKeys: jest.fn(),
    } as unknown as jest.Mocked<TokenIssuer>;
    const context = CatalogAuthResolverContext.create({
      logger: mockServices.logger.mock(),
      catalog,
      tokenIssuer,
      auth: mockServices.auth(),
      userInfo: mockUserInfo,
    });

    await context.issueToken({
      sub: 'User:Default/Jane.Doe',
      tokenClaims: { department: 'engineering' },
      userInfo: { email: 'jane@example.com' },
    });

    expect(tokenIssuer.issueToken).toHaveBeenLastCalledWith({
      sub: 'user:default/jane.doe',
      ent: ['user:default/jane.doe'],
      tokenClaims: { department: 'engineering' },
      tokenOnlyClaims: {},
    });
    expect(mockUserInfo.addUserInfo).toHaveBeenLastCalledWith({
      claims: {
        sub: 'user:default/jane.doe',
        ent: ['user:default/jane.doe'],
        email: 'jane@example.com',
      },
    });

    // Token claims and user info can be added to the deprecated claims
    // parameter, whose additional claims keep their previous behavior
    await context.issueToken({
      claims: { sub: 'user:default/jane.doe', custom: 'value' },
      tokenClaims: { department: 'engineering' },
      userInfo: { email: 'jane@example.com' },
    });
    expect(tokenIssuer.issueToken).toHaveBeenLastCalledWith({
      sub: 'user:default/jane.doe',
      ent: ['user:default/jane.doe'],
      tokenClaims: { department: 'engineering' },
      tokenOnlyClaims: { custom: 'value' },
    });
    expect(mockUserInfo.addUserInfo).toHaveBeenLastCalledWith({
      claims: {
        sub: 'user:default/jane.doe',
        ent: ['user:default/jane.doe'],
        custom: 'value',
        email: 'jane@example.com',
      },
    });

    // The subject can't be passed both ways
    await expect(
      context.issueToken({
        claims: { sub: 'user:default/jane.doe' },
        sub: 'user:default/john.doe',
      } as any),
    ).rejects.toThrow(
      'The sub and ent claims must either be passed through the deprecated claims parameter, or directly, but not both',
    );
  });
});
