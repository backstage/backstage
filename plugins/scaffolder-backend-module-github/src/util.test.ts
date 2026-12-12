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

import { Octokit } from 'octokit';
import { retry } from '@octokit/plugin-retry';
import { mockServices } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import {
  DefaultGithubCredentialsProvider,
  GithubCredentialsProvider,
  ScmIntegrations,
} from '@backstage/integration';
import { getOctokitClient, getOctokitOptions, isRetryEnabled } from './util';

jest.mock('octokit', () => ({
  Octokit: Object.assign(jest.fn(), {
    plugin: jest.fn(),
  }),
}));

jest.mock('@octokit/plugin-retry', () => ({
  retry: jest.fn(),
}));

const mockOctokitInstance = { request: jest.fn() };
const MockOctokit = Octokit as unknown as jest.MockedClass<typeof Octokit> & {
  plugin: jest.Mock;
};

describe('isRetryEnabled', () => {
  it.each([
    {
      description: 'returns false when retries is == 0',
      options: { retries: 0 },
      expected: false,
    },
    {
      description: 'returns false when retries is <= 0',
      options: { retries: -10 },
      expected: false,
    },
    {
      description: 'returns false when retryAfter is == 0',
      options: { retries: 1, retryAfter: 0 },
      expected: false,
    },
    {
      description: 'returns false when retryAfter is <= 0',
      options: { retries: 1, retryAfter: -10 },
      expected: false,
    },
    {
      description: 'returns true when retryOptions is undefined',
      options: undefined,
      expected: true,
    },
    {
      description: 'returns true when retries is > 0 and retryAfter is > 0',
      options: { retries: 5, retryAfter: 5 },
      expected: true,
    },
  ])('$description', ({ options, expected }) => {
    expect(isRetryEnabled(options)).toBe(expected);
  });
});

describe('getOctokitClient', () => {
  const logger = mockServices.logger.mock();
  const octokitOptions = {
    auth: 'test-token',
    baseUrl: 'https://api.github.com',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    MockOctokit.mockReturnValue(mockOctokitInstance as any);
    MockOctokit.plugin.mockReturnValue(MockOctokit);
  });

  it('returns a plain Octokit client when retries is 0', () => {
    const retryOptions = { retries: 0 };
    const client = getOctokitClient(octokitOptions, logger, retryOptions);

    expect(MockOctokit.plugin).not.toHaveBeenCalled();
    expect(MockOctokit).toHaveBeenCalledWith({
      ...octokitOptions,
      log: logger,
    });
    expect(client).toBe(mockOctokitInstance);
  });

  it('returns a plain Octokit client when retryAfter is 0', () => {
    const retryOptions = { retries: 3, retryAfter: 0 };
    const client = getOctokitClient(octokitOptions, logger, retryOptions);

    expect(MockOctokit.plugin).not.toHaveBeenCalled();
    expect(MockOctokit).toHaveBeenCalledWith({
      ...octokitOptions,
      log: logger,
    });
    expect(client).toBe(mockOctokitInstance);
  });

  it('returns a retry-enabled Octokit client with default retries and delay when retryOptions is undefined', () => {
    const client = getOctokitClient(octokitOptions, logger);

    expect(MockOctokit.plugin).toHaveBeenCalledWith(retry);
    expect(MockOctokit).toHaveBeenCalledWith({
      ...octokitOptions,
      request: {
        retries: 3,
        retryAfter: 1000,
      },
      log: logger,
    });
    expect(client).toBe(mockOctokitInstance);
  });

  it('returns a retry-enabled Octokit client with custom retries and delay', () => {
    const retryOptions = { retries: 5, retryAfter: 2000 };
    const client = getOctokitClient(octokitOptions, logger, retryOptions);

    expect(MockOctokit.plugin).toHaveBeenCalledWith(retry);
    expect(MockOctokit).toHaveBeenCalledWith({
      ...octokitOptions,
      request: {
        retries: 5,
        retryAfter: 2000,
      },
      log: logger,
    });
    expect(client).toBe(mockOctokitInstance);
  });

  it('merges existing request options when building retry client', () => {
    const optionsWithRequest = {
      ...octokitOptions,
      request: { timeout: 60_000 },
    };

    const retryOptions = { retries: 3, retryAfter: 1000 };
    getOctokitClient(optionsWithRequest, logger, retryOptions);

    expect(MockOctokit).toHaveBeenCalledWith({
      ...optionsWithRequest,
      request: {
        timeout: 60_000,
        retries: 3,
        retryAfter: 1000,
      },
      log: logger,
    });
  });
});

describe('getOctokitOptions', () => {
  const integrations = ScmIntegrations.fromConfig(
    new ConfigReader({
      integrations: {
        github: [{ host: 'github.com', token: 'integration-token' }],
      },
    }),
  );
  const getCredentials = jest.fn().mockResolvedValue({
    token: 'integration-token',
    type: 'token',
  });
  const credentialsProvider: GithubCredentialsProvider = { getCredentials };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requires an explicit token without resolving integration credentials', async () => {
    await expect(
      getOctokitOptions({
        integrations,
        credentialsProvider,
        requireScmUserCredentials: true,
        host: 'github.com',
        owner: 'backstage',
        repo: 'backstage',
      }),
    ).rejects.toThrow(
      'No user credentials provided for host github.com, but scaffolder.requireScmUserCredentials is enabled',
    );

    await expect(
      getOctokitOptions({
        integrations,
        credentialsProvider,
        requireScmUserCredentials: true,
        token: 'user-token',
        host: 'github.com',
        owner: 'backstage',
        repo: 'backstage',
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        auth: 'user-token',
        baseUrl: 'https://api.github.com',
      }),
    );
    expect(getCredentials).not.toHaveBeenCalled();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('throws a clear error when GitHub Apps are configured but no token is returned', async () => {
    const appIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          github: [
            {
              host: 'github.com',
              apps: [
                {
                  appId: 123,
                  clientId: 'client-id',
                  clientSecret: 'client-secret',
                  webhookSecret: 'webhook-secret',
                  privateKey: 'private-key',
                },
              ],
            },
          ],
        },
      }),
    );

    jest
      .spyOn(DefaultGithubCredentialsProvider, 'fromIntegrations')
      .mockReturnValue({
        getCredentials: jest.fn().mockResolvedValue({
          token: undefined,
          type: 'app',
        }),
      } as any);

    await expect(
      getOctokitOptions({
        integrations: appIntegrations,
        host: 'github.com',
        owner: 'backstage',
        repo: 'backstage',
      }),
    ).rejects.toThrow(
      'None of the GitHub Apps configured for github.com are installed on backstage, or the owner may be filtered out by allowedInstallationOwners. See https://backstage.io/docs/auth/github/provider for more details.',
    );
  });

  it('throws the generic no-token error when a custom credentialsProvider returns no token', async () => {
    const appIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          github: [
            {
              host: 'github.com',
              apps: [
                {
                  appId: 123,
                  clientId: 'client-id',
                  clientSecret: 'client-secret',
                  webhookSecret: 'webhook-secret',
                  privateKey: 'private-key',
                },
              ],
            },
          ],
        },
      }),
    );

    const customProvider: GithubCredentialsProvider = {
      getCredentials: jest.fn().mockResolvedValue({
        token: undefined,
        type: 'token',
      }),
    };

    await expect(
      getOctokitOptions({
        integrations: appIntegrations,
        credentialsProvider: customProvider,
        host: 'github.com',
        owner: 'backstage',
        repo: 'backstage',
      }),
    ).rejects.toThrow(
      'No token available for host: github.com, with owner backstage, and repo backstage. Make sure GitHub auth is configured correctly. See https://backstage.io/docs/auth/github/provider for more details.',
    );
  });
});
