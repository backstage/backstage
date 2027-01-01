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

import { mockCredentials } from '@backstage/backend-test-utils';
import { runInNewContext } from 'node:vm';
import {
  createCredentialsWithNonePrincipal,
  createCredentialsWithServicePrincipal,
  createCredentialsWithUserPrincipal,
  getTokenVerificationErrorLogMetadata,
  toInternalBackstageCredentials,
} from './helpers';

describe('getTokenVerificationErrorLogMetadata', () => {
  it('recognizes JOSE diagnostics on an error from another realm', () => {
    const error = Object.assign(runInNewContext('new Error("dummy message")'), {
      name: 'JWTClaimValidationFailed',
      code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
      claim: 'iss',
      reason: 'mismatch',
      payload: { sub: 'dummy-identity' },
      cause: { payload: { sub: 'dummy-identity' } },
    });

    expect(getTokenVerificationErrorLogMetadata(error)).toStrictEqual({
      code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
      claim: 'iss',
      reason: 'mismatch',
    });
    expect(
      getTokenVerificationErrorLogMetadata(error, {
        expectedIssuer: 'https://backstage.example.com/api/auth',
      }),
    ).toStrictEqual({
      code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
      claim: 'iss',
      reason: 'mismatch',
      expectedIssuer: 'https://backstage.example.com/api/auth',
    });
    expect(
      getTokenVerificationErrorLogMetadata(
        { ...error, claim: 'aud', message: 'dummy message' },
        { expectedIssuer: 'https://backstage.example.com/api/auth' },
      ),
    ).toStrictEqual({
      code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
      claim: 'aud',
      reason: 'mismatch',
    });
  });

  it('omits unknown codes and non-string claim diagnostics', () => {
    const error = Object.assign(new Error('dummy message'), {
      code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
      claim: { sub: 'dummy-identity' },
      reason: ['dummy-reason'],
    });

    expect(getTokenVerificationErrorLogMetadata(error)).toStrictEqual({
      code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
    });
    expect(
      getTokenVerificationErrorLogMetadata({
        ...error,
        name: 'Error',
        message: 'dummy message',
        code: 'ERR_JWT_DUMMY_CODE',
      }),
    ).toStrictEqual({ name: 'Error' });
  });
});

describe('credentials', () => {
  it('should be created', () => {
    expect(createCredentialsWithServicePrincipal('my-service')).toEqual({
      $$type: '@backstage/BackstageCredentials',
      version: 'v1',
      principal: {
        type: 'service',
        subject: 'my-service',
      },
    });

    expect(
      createCredentialsWithUserPrincipal('user:default/mock', 'my-token'),
    ).toEqual({
      $$type: '@backstage/BackstageCredentials',
      version: 'v1',
      principal: {
        type: 'user',
        userEntityRef: 'user:default/mock',
      },
    });

    expect(
      createCredentialsWithUserPrincipal(
        'user:default/mock',
        'my-token',
        undefined,
        'my-actor',
      ),
    ).toEqual({
      $$type: '@backstage/BackstageCredentials',
      version: 'v1',
      principal: {
        type: 'user',
        userEntityRef: 'user:default/mock',
        actor: { type: 'service', subject: 'my-actor' },
      },
    });

    expect(createCredentialsWithNonePrincipal()).toEqual({
      $$type: '@backstage/BackstageCredentials',
      version: 'v1',
      principal: {
        type: 'none',
      },
    });
  });

  it('should not include tokens when serialized', () => {
    expect(
      JSON.stringify(
        createCredentialsWithServicePrincipal('my-service', 'my-token'),
      ),
    ).not.toMatch(/my-token/);

    expect(
      JSON.stringify(
        createCredentialsWithUserPrincipal('user:default/mock', 'my-token'),
      ),
    ).not.toMatch(/my-token/);
  });

  it('should convert mock credentials to internal form', () => {
    expect(
      toInternalBackstageCredentials(mockCredentials.none()),
    ).toMatchObject({ version: 'v1', principal: { type: 'none' } });

    expect(
      toInternalBackstageCredentials(mockCredentials.user()),
    ).toMatchObject({
      version: 'v1',
      token: mockCredentials.user.token(),
      principal: { type: 'user', userEntityRef: 'user:default/mock' },
    });

    expect(
      toInternalBackstageCredentials(
        mockCredentials.user('user:default/other'),
      ),
    ).toMatchObject({
      version: 'v1',
      token: mockCredentials.user.token('user:default/other'),
      principal: { type: 'user', userEntityRef: 'user:default/other' },
    });

    expect(
      toInternalBackstageCredentials(mockCredentials.limitedUser()),
    ).toMatchObject({
      version: 'v1',
      principal: { type: 'user', userEntityRef: 'user:default/mock' },
    });

    expect(
      toInternalBackstageCredentials(mockCredentials.service()),
    ).toMatchObject({
      version: 'v1',
      principal: { type: 'service', subject: 'external:test-service' },
    });

    expect(
      toInternalBackstageCredentials(mockCredentials.service('plugin:other')),
    ).toMatchObject({
      version: 'v1',
      principal: { type: 'service', subject: 'plugin:other' },
    });
  });

  it('should retain allAccessRestrictions through internal conversion but omit from serialization', () => {
    const restrictionsMap = new Map(
      Object.entries({ catalog: { permissionNames: ['do.it'] } }),
    );
    const credentials = createCredentialsWithServicePrincipal(
      'my-service',
      undefined,
      { permissionNames: ['do.it'] },
      restrictionsMap,
    );

    const internal = toInternalBackstageCredentials(credentials);
    expect(internal.allAccessRestrictions).toBe(restrictionsMap);
    expect(internal.allAccessRestrictions?.get('catalog')).toEqual({
      permissionNames: ['do.it'],
    });

    const serialized = JSON.stringify(credentials);
    expect(serialized).not.toMatch(/allAccessRestrictions/);
  });

  it('should have a serializable form both as strings and as JSON', () => {
    const simpleService = createCredentialsWithServicePrincipal('my-service');
    expect(String(simpleService)).toMatchInlineSnapshot(
      `"backstageCredentials{servicePrincipal{my-service}}"`,
    );
    expect(JSON.stringify(simpleService)).toMatchInlineSnapshot(
      `"{"$$type":"@backstage/BackstageCredentials","version":"v1","principal":{"type":"service","subject":"my-service"}}"`,
    );

    const serviceWithAccessRestrictions = createCredentialsWithServicePrincipal(
      'my-service',
      undefined,
      {
        permissionNames: ['perm'],
        permissionAttributes: {
          action: ['read'],
        },
      },
    );
    expect(String(serviceWithAccessRestrictions)).toMatchInlineSnapshot(
      `"backstageCredentials{servicePrincipal{my-service,accessRestrictions=cXWOJgUirHkHNZIowUi/YO5nwEwhTicC38iXi2XTYCk}}"`,
    );
    expect(JSON.stringify(serviceWithAccessRestrictions)).toMatchInlineSnapshot(
      `"{"$$type":"@backstage/BackstageCredentials","version":"v1","principal":{"type":"service","subject":"my-service","accessRestrictions":{"permissionNames":["perm"],"permissionAttributes":{"action":["read"]}}}}"`,
    );

    const simpleUser = createCredentialsWithUserPrincipal(
      'user:default/mock',
      'my-token',
    );
    expect(String(simpleUser)).toMatchInlineSnapshot(
      `"backstageCredentials{userPrincipal{user:default/mock}}"`,
    );
    expect(JSON.stringify(simpleUser)).toMatchInlineSnapshot(
      `"{"$$type":"@backstage/BackstageCredentials","version":"v1","principal":{"type":"user","userEntityRef":"user:default/mock"}}"`,
    );

    const userWithActor = createCredentialsWithUserPrincipal(
      'user:default/mock',
      'my-token',
      undefined,
      'my-actor',
    );
    expect(String(userWithActor)).toMatchInlineSnapshot(
      `"backstageCredentials{userPrincipal{user:default/mock,actor={servicePrincipal{my-actor}}}}"`,
    );
    expect(JSON.stringify(userWithActor)).toMatchInlineSnapshot(
      `"{"$$type":"@backstage/BackstageCredentials","version":"v1","principal":{"type":"user","userEntityRef":"user:default/mock","actor":{"type":"service","subject":"my-actor"}}}"`,
    );

    const none = createCredentialsWithNonePrincipal();
    expect(String(none)).toMatchInlineSnapshot(
      `"backstageCredentials{nonePrincipal}"`,
    );
    expect(JSON.stringify(none)).toMatchInlineSnapshot(
      `"{"$$type":"@backstage/BackstageCredentials","version":"v1","principal":{"type":"none"}}"`,
    );
  });
});
