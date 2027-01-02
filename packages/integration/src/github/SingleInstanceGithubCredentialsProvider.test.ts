/*
 * Copyright 2020 The Backstage Authors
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

import { GithubCredentialsProvider } from './types';

const octokit = {
  paginate: async (fn: any) => (await fn()).data,
  apps: {
    listInstallations: jest.fn(),
    listReposAccessibleToInstallation: jest.fn(),
    createInstallationAccessToken: jest.fn(),
  },
};

const mockCreateAppAuth = jest.fn();

jest.mock('@octokit/auth-app', () => ({
  createAppAuth: (...args: any[]) => mockCreateAppAuth(...args),
}));

jest.mock('@octokit/rest', () => {
  class Octokit {
    constructor() {
      return octokit;
    }
  }
  return { Octokit };
});

import {
  GithubAppCredentialsMux,
  SingleInstanceGithubCredentialsProvider,
} from './SingleInstanceGithubCredentialsProvider';
import { RestEndpointMethodTypes } from '@octokit/rest';
import { DateTime } from 'luxon';

describe('SingleInstanceGithubCredentialsProvider tests', () => {
  let github: GithubCredentialsProvider;

  beforeEach(() => {
    jest.resetAllMocks();
    mockCreateAppAuth.mockReturnValue(async (opts: { type: string }) => {
      if (opts.type === 'app') {
        return { token: 'mock-jwt-token' };
      }
      throw new Error(`Unexpected auth type: ${opts.type}`);
    });
    github = SingleInstanceGithubCredentialsProvider.create({
      host: 'github.com',
      apps: [
        {
          appId: 1,
          privateKey: 'privateKey',
          webhookSecret: '123',
          clientId: 'CLIENT_ID',
          clientSecret: 'CLIENT_SECRET',
        },
      ],
      token: 'hardcoded_token',
    });
  });

  it('create repository specific tokens', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'selected',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    const { token, headers, type } = await github.getCredentials({
      url: 'https://github.com/backstage/foobar',
    });
    expect(type).toEqual('app');
    expect(token).toEqual('secret_token');
    expect(headers).toEqual({ Authorization: 'Bearer secret_token' });

    // fallback to the configured token if no application is matching
    await expect(
      github.getCredentials({
        url: 'https://github.com/404/foobar',
      }),
    ).resolves.toEqual({
      headers: {
        Authorization: 'Bearer hardcoded_token',
      },
      token: 'hardcoded_token',
      type: 'token',
    });
  });

  it('creates tokens for an organization', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    const { token, headers } = await github.getCredentials({
      url: 'https://github.com/backstage',
    });

    expect(headers).toEqual({ Authorization: 'Bearer secret_token' });
    expect(token).toEqual('secret_token');
  });

  it('should ignore null entries in the installations list', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        null,
        {
          id: 1,
          repository_selection: 'all',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as unknown as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    const { token } = await github.getCredentials({
      url: 'https://github.com/backstage',
    });

    expect(token).toEqual('secret_token');
  });

  it('creates tokens for an organization with multiple configured apps', async () => {
    const multipleGithubApps = SingleInstanceGithubCredentialsProvider.create({
      host: 'github.com',
      apps: [
        {
          appId: 1,
          privateKey: 'privateKey',
          webhookSecret: '123',
          clientId: 'CLIENT_ID',
          clientSecret: 'CLIENT_SECRET',
          allowedInstallationOwners: ['not-allowed'],
        },
        {
          appId: 2,
          privateKey: 'privateKey_2',
          webhookSecret: '456',
          clientId: 'CLIENT_ID_2',
          clientSecret: 'CLIENT_SECRET_2',
          allowedInstallationOwners: ['allowed'],
        },
      ],
    });

    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 2,
          repository_selection: 'all',
          account: {
            login: 'allowed',
          },
        },
        {
          id: 2,
          repository_selection: 'all',
          account: {
            login: 'not-allowed',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValue({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    const { token, headers } = await multipleGithubApps.getCredentials({
      url: 'https://github.com/allowed',
    });

    expect(headers).toEqual({ Authorization: 'Bearer secret_token' });
    expect(token).toEqual('secret_token');
  });

  it('does not return a token where the organisation is not in the allowedInstallationsList', async () => {
    github = SingleInstanceGithubCredentialsProvider.create({
      host: 'github.com',
      apps: [
        {
          appId: 1,
          privateKey: 'privateKey',
          webhookSecret: '123',
          clientId: 'CLIENT_ID',
          clientSecret: 'CLIENT_SECRET',
          allowedInstallationOwners: ['backstage'],
        },
      ],
    });

    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    const { token, headers } = await github.getCredentials({
      url: 'https://github.com/RoadiehHQ',
    });

    expect(headers).toEqual(undefined);
    expect(token).toEqual(undefined);
  });

  it('should not fail to issue tokens for an organization when there is a case mismatch in the organization name', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'selected',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
        repository_selection: 'selected',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    octokit.apps.listReposAccessibleToInstallation.mockReturnValue({
      data: [{ name: 'some-repo' }],
    } as unknown as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response']);

    const { token, headers } = await github.getCredentials({
      url: 'https://github.com/Backstage',
    });
    const expectedToken = 'secret_token';
    expect(headers).toEqual({ Authorization: `Bearer ${expectedToken}` });
    expect(token).toEqual('secret_token');
  });

  it('should not fail to issue tokens for an organization when the app is installed for a single repo', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'selected',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
        repository_selection: 'selected',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    octokit.apps.listReposAccessibleToInstallation.mockReturnValue({
      data: [{ name: 'some-repo' }],
    } as unknown as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response']);

    const { token, headers } = await github.getCredentials({
      url: 'https://github.com/backstage',
    });
    const expectedToken = 'secret_token';
    expect(headers).toEqual({ Authorization: `Bearer ${expectedToken}` });
    expect(token).toEqual('secret_token');
  });

  it('should throw if the app is suspended', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          suspended_by: {
            login: 'admin',
          },
          repository_selection: 'all',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    await expect(
      github.getCredentials({
        url: 'https://github.com/backstage',
      }),
    ).rejects.toThrow('The GitHub application for backstage is suspended');
  });

  it('should return the default token when the call to github return a status that is not recognized', async () => {
    octokit.apps.listInstallations.mockRejectedValue({
      status: 404,
      message: 'NotFound',
    });

    await expect(
      github.getCredentials({
        url: 'https://github.com/backstage',
      }),
    ).rejects.toMatchObject({ status: 404, message: 'NotFound' });
  });

  it('should return the default token if no app is configured', async () => {
    const githubProvider = SingleInstanceGithubCredentialsProvider.create({
      host: 'github.com',
      apps: [],
      token: 'fallback_token',
    });

    await expect(
      githubProvider.getCredentials({
        url: 'https://github.com/404/foobar',
      }),
    ).resolves.toEqual(expect.objectContaining({ token: 'fallback_token' }));
  });

  it('should return the configured token if there are no installations', async () => {
    const githubProvider = SingleInstanceGithubCredentialsProvider.create({
      host: 'github.com',
      apps: [
        {
          appId: 1,
          privateKey: 'privateKey',
          webhookSecret: '123',
          clientId: 'CLIENT_ID',
          clientSecret: 'CLIENT_SECRET',
        },
      ],
      token: 'hardcoded_token',
    });
    octokit.apps.listInstallations.mockResolvedValue({
      data: [],
    } as unknown as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    await expect(
      githubProvider.getCredentials({
        url: 'https://github.com/backstage',
      }),
    ).resolves.toEqual(expect.objectContaining({ token: 'hardcoded_token' }));
  });

  it('should return undefined if no token or apps are configured', async () => {
    const githubProvider = SingleInstanceGithubCredentialsProvider.create({
      host: 'github.com',
    });

    await expect(
      githubProvider.getCredentials({
        url: 'https://github.com/backstage',
      }),
    ).resolves.toEqual({ headers: undefined, token: undefined, type: 'token' });
  });

  it('should to create a token for the organization ignoring case sensitive', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: {
            login: 'BACKSTAGE',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    const { token, headers } = await github.getCredentials({
      url: 'https://github.com/backstage',
    });

    expect(headers).toEqual({ Authorization: 'Bearer secret_token' });
    expect(token).toEqual('secret_token');
  });

  it('should not throw when paginate response is an array of repositories', async () => {
    const repoName = 'foobar';
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
        repository_selection: 'selected',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    octokit.apps.listReposAccessibleToInstallation.mockReturnValue({
      data: [{ name: repoName }],
    } as unknown as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response']);

    await expect(
      github.getCredentials({
        url: `https://github.com/backstage/${repoName}`,
      }),
    ).resolves.not.toThrow();
  });

  it('should not throw when paginate response is an object with a property containing an array of repositories', async () => {
    const repoName = 'foobar';
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
        repository_selection: 'selected',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    octokit.apps.listReposAccessibleToInstallation.mockReturnValue({
      data: {
        repositories: [{ name: repoName }],
      },
    } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response']);

    await expect(
      github.getCredentials({
        url: `https://github.com/backstage/${repoName}`,
      }),
    ).resolves.not.toThrow();
  });

  it('should cache access token', async () => {
    octokit.apps.listInstallations.mockReturnValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockReturnValue({
      data: {
        expires_at: DateTime.local().plus({ minutes: 11 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    await github.getCredentials({ url: 'https://github.com/backstage' });
    await github.getCredentials({ url: 'https://github.com/backstage' });

    expect(octokit.apps.listInstallations.mock.calls.length).toBe(1);
    expect(octokit.apps.createInstallationAccessToken.mock.calls.length).toBe(
      1,
    );
  });

  it('should expire access token cache when less than 10 mins before token expires', async () => {
    octokit.apps.listInstallations.mockReturnValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: {
            login: 'backstage',
          },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockReturnValue({
      data: {
        expires_at: DateTime.local()
          .plus({ minutes: 9, seconds: 59, milliseconds: 999 })
          .toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    await github.getCredentials({ url: 'https://github.com/backstage' });
    await github.getCredentials({ url: 'https://github.com/backstage' });

    // The installations cache is independent of the token cache, and stays
    // fresh across token refreshes.
    expect(octokit.apps.listInstallations.mock.calls.length).toBe(1);
    expect(octokit.apps.createInstallationAccessToken.mock.calls.length).toBe(
      2,
    );
  });

  it('should cache the installations list across requests for different owners', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: {
        etag: '123',
      },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: { login: 'org-a' },
        },
        {
          id: 2,
          repository_selection: 'all',
          account: { login: 'org-b' },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValue({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    await github.getCredentials({ url: 'https://github.com/org-a' });
    await github.getCredentials({ url: 'https://github.com/org-b' });

    expect(octokit.apps.listInstallations.mock.calls.length).toBe(1);
  });

  it('should not expose cached installation data to mutation', async () => {
    const mux = new GithubAppCredentialsMux({
      host: 'github.com',
      apps: [
        {
          appId: 1,
          privateKey: 'privateKey',
          webhookSecret: '123',
          clientId: 'CLIENT_ID',
          clientSecret: 'CLIENT_SECRET',
        },
      ],
    });
    octokit.apps.listInstallations.mockResolvedValue({
      headers: { etag: '123' },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: { login: 'backstage' },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    const first = await mux.getAllInstallations();
    (first[0].account as { login: string }).login = 'changed';

    const second = await mux.getAllInstallations();
    expect(second[0].account).toMatchObject({ login: 'backstage' });
    expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(1);
  });

  it('should not enumerate installations outside the allowedInstallationOwners list', async () => {
    const mux = new GithubAppCredentialsMux({
      host: 'github.com',
      apps: [
        {
          appId: 1,
          privateKey: 'privateKey',
          webhookSecret: '123',
          clientId: 'CLIENT_ID',
          clientSecret: 'CLIENT_SECRET',
          allowedInstallationOwners: ['ORG-A', 'org-b'],
        },
      ],
    });
    octokit.apps.listInstallations.mockResolvedValue({
      headers: { etag: '123' },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: { login: 'Org-A' },
        },
        {
          id: 2,
          repository_selection: 'all',
          account: { login: 'ORG-B' },
        },
        {
          id: 3,
          repository_selection: 'all',
          account: { login: 'org-c' },
        },
        {
          id: 4,
          repository_selection: 'all',
          account: null,
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    const installations = await mux.getAllInstallations();

    // Owners within the allow list are enumerated regardless of casing on
    // either side, while all other installations are left out
    expect(installations).toHaveLength(2);
    expect(installations[0].account).toMatchObject({ login: 'Org-A' });
    expect(installations[1].account).toMatchObject({ login: 'ORG-B' });
  });

  it('should enumerate all installations for apps without an allowedInstallationOwners list', async () => {
    const mux = new GithubAppCredentialsMux({
      host: 'github.com',
      apps: [
        {
          appId: 1,
          privateKey: 'privateKey',
          webhookSecret: '123',
          clientId: 'CLIENT_ID',
          clientSecret: 'CLIENT_SECRET',
          allowedInstallationOwners: ['org-a'],
        },
        {
          appId: 2,
          privateKey: 'privateKey2',
          webhookSecret: '456',
          clientId: 'CLIENT_ID_2',
          clientSecret: 'CLIENT_SECRET',
        },
      ],
    });
    octokit.apps.listInstallations.mockResolvedValue({
      headers: { etag: '123' },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: { login: 'org-a' },
        },
        {
          id: 2,
          repository_selection: 'all',
          account: { login: 'org-b' },
        },
        {
          id: 3,
          repository_selection: 'all',
          account: null,
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    const installations = await mux.getAllInstallations();

    // Each app applies its own allow list: the first app only contributes
    // org-a, while the second one without a list contributes everything
    expect(installations).toHaveLength(4);
    expect(
      installations.map(
        i => (i.account as { login?: string } | null)?.login ?? null,
      ),
    ).toEqual(['org-a', 'org-a', 'org-b', null]);
  });

  it('should de-duplicate concurrent installation lookups', async () => {
    let resolveListInstallations!: (value: unknown) => void;
    octokit.apps.listInstallations.mockReturnValue(
      new Promise(resolve => {
        resolveListInstallations = resolve;
      }),
    );

    octokit.apps.createInstallationAccessToken.mockResolvedValue({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    const first = github.getCredentials({
      url: 'https://github.com/backstage',
    });
    const second = github.getCredentials({
      url: 'https://github.com/backstage',
    });

    resolveListInstallations({
      headers: { etag: '123' },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: { login: 'backstage' },
        },
      ],
    });

    await Promise.all([first, second]);

    expect(octokit.apps.listInstallations.mock.calls.length).toBe(1);
  });

  it('should not cache a failed installation lookup', async () => {
    octokit.apps.listInstallations
      .mockRejectedValueOnce({ status: 500, message: 'Boom' })
      .mockResolvedValueOnce({
        headers: { etag: '123' },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: { login: 'backstage' },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken.mockResolvedValue({
      data: {
        expires_at: DateTime.local().plus({ hours: 1 }).toString(),
        token: 'secret_token',
      },
    } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    await expect(
      github.getCredentials({ url: 'https://github.com/backstage' }),
    ).rejects.toMatchObject({ status: 500, message: 'Boom' });

    const { token } = await github.getCredentials({
      url: 'https://github.com/backstage',
    });
    expect(token).toEqual('secret_token');
    expect(octokit.apps.listInstallations.mock.calls.length).toBe(2);
  });

  it('should refresh the installations cache when a lookup misses the cached list', async () => {
    jest.useFakeTimers({ now: new Date('2024-01-01T12:00:00Z') });
    try {
      octokit.apps.listInstallations
        .mockResolvedValueOnce({
          headers: { etag: '1' },
          data: [],
        } as unknown as RestEndpointMethodTypes['apps']['listInstallations']['response'])
        .mockResolvedValueOnce({
          headers: { etag: '2' },
          data: [
            {
              id: 1,
              repository_selection: 'all',
              account: { login: 'backstage' },
            },
          ],
        } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValue({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'secret_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      // Prime the cache with an empty installations list.
      const first = await github.getCredentials({
        url: 'https://github.com/backstage',
      });
      expect(first.type).toEqual('token');
      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(1);

      // Advance past the refresh throttle before the second lookup so the
      // miss is allowed to trigger a refresh.
      jest.setSystemTime(new Date('2024-01-01T12:02:00Z'));

      const { token } = await github.getCredentials({
        url: 'https://github.com/backstage',
      });
      expect(token).toEqual('secret_token');
      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('should throttle on-miss refreshes of the installations cache', async () => {
    jest.useFakeTimers({ now: new Date('2024-01-01T12:00:00Z') });
    try {
      octokit.apps.listInstallations.mockResolvedValue({
        headers: { etag: '1' },
        data: [],
      } as unknown as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      // Prime the cache with an empty list.
      await github.getCredentials({ url: 'https://github.com/x' });
      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(1);

      // Past the throttle window — miss triggers a single refresh.
      jest.setSystemTime(new Date('2024-01-01T12:02:00Z'));
      await github.getCredentials({ url: 'https://github.com/y' });
      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(2);

      // Inside the throttle window — subsequent misses reuse the cache.
      jest.setSystemTime(new Date('2024-01-01T12:02:30Z'));
      await github.getCredentials({ url: 'https://github.com/z' });
      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('should throttle failed on-miss refreshes of the installations cache', async () => {
    jest.useFakeTimers({ now: new Date('2024-01-01T12:00:00Z') });
    try {
      octokit.apps.listInstallations
        .mockResolvedValueOnce({
          headers: { etag: '1' },
          data: [],
        } as unknown as RestEndpointMethodTypes['apps']['listInstallations']['response'])
        .mockRejectedValueOnce({ status: 500, message: 'Boom' });

      await github.getCredentials({ url: 'https://github.com/x' });
      jest.setSystemTime(new Date('2024-01-01T12:02:00Z'));

      await expect(
        github.getCredentials({ url: 'https://github.com/y' }),
      ).rejects.toMatchObject({ status: 500, message: 'Boom' });

      jest.setSystemTime(new Date('2024-01-01T12:02:30Z'));
      await github.getCredentials({ url: 'https://github.com/z' });

      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('should drop the installations cache when the installation is no longer valid', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: { etag: '1' },
      data: [
        {
          id: 1,
          repository_selection: 'all',
          account: { login: 'backstage' },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken
      .mockRejectedValueOnce(
        Object.assign(new Error('Gone'), { status: 410, name: 'HttpError' }),
      )
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'secret_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    await expect(
      github.getCredentials({ url: 'https://github.com/backstage' }),
    ).rejects.toMatchObject({ status: 410 });

    const { token } = await github.getCredentials({
      url: 'https://github.com/backstage',
    });
    expect(token).toEqual('secret_token');
    // First call fetched installations, the error dropped the cache, so the
    // second call re-fetches before succeeding.
    expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(2);
  });

  it('should refresh the installations cache after the TTL expires', async () => {
    jest.useFakeTimers({ now: new Date('2024-01-01T12:00:00Z') });
    try {
      octokit.apps.listInstallations.mockResolvedValue({
        headers: { etag: '123' },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: { login: 'backstage' },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValue({
        data: {
          expires_at: DateTime.local().plus({ minutes: 9 }).toString(),
          token: 'secret_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      await github.getCredentials({ url: 'https://github.com/backstage' });
      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(1);

      jest.setSystemTime(new Date('2024-01-01T12:15:00Z'));

      await github.getCredentials({ url: 'https://github.com/backstage' });
      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('should refresh cached selected repositories on a repo miss so newly created repos work', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: { etag: '123' },
      data: [
        {
          id: 1,
          repository_selection: 'selected',
          account: { login: 'backstage' },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'initial_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response'])
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'refreshed_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    octokit.apps.listReposAccessibleToInstallation
      .mockResolvedValueOnce({
        data: { repositories: [{ name: 'existing-repo' }] },
      } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response'])
      .mockResolvedValueOnce({
        data: {
          repositories: [{ name: 'existing-repo' }, { name: 'new-repo' }],
        },
      } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response']);

    // Initial org-level lookup (e.g. during repo creation) caches only existing-repo.
    const initial = await github.getCredentials({
      url: 'https://github.com/backstage',
    });
    expect(initial.token).toEqual('initial_token');

    // Subsequent lookup for the newly created repo refreshes the allowlist and succeeds.
    const next = await github.getCredentials({
      url: 'https://github.com/backstage/new-repo',
    });
    expect(next.token).toEqual('refreshed_token');
    expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(2);
  });

  it('should throttle on-miss refreshes of cached selected repositories', async () => {
    jest.useFakeTimers({ now: new Date('2024-01-01T12:00:00Z') });
    try {
      octokit.apps.listInstallations.mockResolvedValue({
        headers: { etag: '123' },
        data: [
          {
            id: 1,
            repository_selection: 'selected',
            account: { login: 'backstage' },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValue({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'secret_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      octokit.apps.listReposAccessibleToInstallation.mockResolvedValue({
        data: { repositories: [{ name: 'existing-repo' }] },
      } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response']);

      // Warm cache with org lookup.
      await github.getCredentials({ url: 'https://github.com/backstage' });
      expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(
        1,
      );

      // First miss triggers a single refresh and still throws.
      await expect(
        github.getCredentials({
          url: 'https://github.com/backstage/missing-repo',
        }),
      ).rejects.toThrow(
        'The Backstage GitHub application used in the backstage organization does not have access to a repository with the name missing-repo',
      );
      expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(
        2,
      );

      // Within the throttle window, subsequent misses for the same owner do not re-fetch.
      jest.setSystemTime(new Date('2024-01-01T12:00:30Z'));
      await expect(
        github.getCredentials({
          url: 'https://github.com/backstage/missing-repo',
        }),
      ).rejects.toThrow(
        'The Backstage GitHub application used in the backstage organization does not have access to a repository with the name missing-repo',
      );
      await expect(
        github.getCredentials({
          url: 'https://github.com/backstage/another-missing-repo',
        }),
      ).rejects.toThrow(
        'The Backstage GitHub application used in the backstage organization does not have access to a repository with the name another-missing-repo',
      );
      expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(
        2,
      );

      // Past the throttle window, a refresh is allowed again.
      jest.setSystemTime(new Date('2024-01-01T12:01:30Z'));
      await expect(
        github.getCredentials({
          url: 'https://github.com/backstage/missing-repo',
        }),
      ).rejects.toThrow(
        'The Backstage GitHub application used in the backstage organization does not have access to a repository with the name missing-repo',
      );
      expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(
        3,
      );
    } finally {
      jest.useRealTimers();
    }
  });

  it('should share an in-flight allowlist refresh across concurrent repo misses', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: { etag: '123' },
      data: [
        {
          id: 1,
          repository_selection: 'selected',
          account: { login: 'backstage' },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    let resolveRefreshRepos!: (value: unknown) => void;
    octokit.apps.createInstallationAccessToken
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'initial_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response'])
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'refreshed_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    octokit.apps.listReposAccessibleToInstallation
      .mockResolvedValueOnce({
        data: { repositories: [{ name: 'existing-repo' }] },
      } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response'])
      .mockReturnValueOnce(
        new Promise(resolve => {
          resolveRefreshRepos = resolve;
        }),
      );

    await github.getCredentials({ url: 'https://github.com/backstage' });

    const first = github.getCredentials({
      url: 'https://github.com/backstage/new-repo',
    });
    const second = github.getCredentials({
      url: 'https://github.com/backstage/new-repo',
    });

    resolveRefreshRepos({
      data: {
        repositories: [{ name: 'existing-repo' }, { name: 'new-repo' }],
      },
    });

    const [firstResult, secondResult] = await Promise.all([first, second]);
    expect(firstResult.token).toEqual('refreshed_token');
    expect(secondResult.token).toEqual('refreshed_token');
    expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(2);
  });

  it('should check cached app credentials before refreshing other apps on a repo miss', async () => {
    const multiAppProvider = SingleInstanceGithubCredentialsProvider.create({
      host: 'github.com',
      apps: [
        {
          appId: 1,
          privateKey: 'privateKey1',
          webhookSecret: '123',
          clientId: 'CLIENT_ID_1',
          clientSecret: 'CLIENT_SECRET_1',
        },
        {
          appId: 2,
          privateKey: 'privateKey2',
          webhookSecret: '456',
          clientId: 'CLIENT_ID_2',
          clientSecret: 'CLIENT_SECRET_2',
        },
      ],
    });

    octokit.apps.listInstallations.mockResolvedValue({
      headers: { etag: '123' },
      data: [
        {
          id: 1,
          repository_selection: 'selected',
          account: { login: 'backstage' },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'app1_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response'])
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'app2_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    octokit.apps.listReposAccessibleToInstallation
      .mockResolvedValueOnce({
        data: { repositories: [{ name: 'repo-a' }] },
      } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response'])
      .mockResolvedValueOnce({
        data: { repositories: [{ name: 'repo-b1' }, { name: 'repo-b2' }] },
      } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response']);

    // Warm both app caches.
    const first = await multiAppProvider.getCredentials({
      url: 'https://github.com/backstage/repo-a',
    });
    expect(first.token).toEqual('app1_token');
    expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(2);

    // Lookups for repositories covered by App 2's cache should not cause App 1 to refresh.
    const b1 = await multiAppProvider.getCredentials({
      url: 'https://github.com/backstage/repo-b1',
    });
    const b2 = await multiAppProvider.getCredentials({
      url: 'https://github.com/backstage/repo-b2',
    });
    expect(b1.token).toEqual('app2_token');
    expect(b2.token).toEqual('app2_token');
    expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(2);
    expect(
      octokit.apps.listReposAccessibleToInstallation,
    ).toHaveBeenCalledTimes(2);
  });

  it('should share cached tokens and allowlist refreshes across different owner casings', async () => {
    octokit.apps.listInstallations.mockResolvedValue({
      headers: { etag: '123' },
      data: [
        {
          id: 1,
          repository_selection: 'selected',
          account: { login: 'backstage' },
        },
      ],
    } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

    octokit.apps.createInstallationAccessToken
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'initial_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response'])
      .mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'refreshed_token',
          repository_selection: 'selected',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

    octokit.apps.listReposAccessibleToInstallation
      .mockResolvedValueOnce({
        data: { repositories: [{ name: 'existing-repo' }] },
      } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response'])
      .mockResolvedValueOnce({
        data: {
          repositories: [{ name: 'existing-repo' }, { name: 'new-repo' }],
        },
      } as RestEndpointMethodTypes['apps']['listReposAccessibleToInstallation']['response']);

    await github.getCredentials({
      url: 'https://github.com/Backstage/existing-repo',
    });
    await github.getCredentials({
      url: 'https://github.com/backstage/existing-repo',
    });
    expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(1);

    const first = await github.getCredentials({
      url: 'https://github.com/Backstage/new-repo',
    });
    const second = await github.getCredentials({
      url: 'https://github.com/backstage/new-repo',
    });
    expect(first.token).toEqual('refreshed_token');
    expect(second.token).toEqual('refreshed_token');
    expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(2);
  });

  describe('public access', () => {
    it('should use an installation token when public access is enabled and owner is not in allowed list', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
            allowedInstallationOwners: ['other-org'],
            publicAccess: true,
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: {
              login: 'other-org',
            },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'public_access_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      const { token, headers, type } = await githubProvider.getCredentials({
        url: 'https://github.com/some-public-org/some-repo',
      });

      expect(type).toEqual('app');
      expect(token).toEqual('public_access_token');
      expect(headers).toEqual({ Authorization: 'Bearer public_access_token' });
    });

    it('should use an installation token when public access is enabled and no installation exists for owner', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
            publicAccess: true,
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [
          {
            id: 42,
            repository_selection: 'all',
            account: {
              login: 'installed-org',
            },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'public_installation_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      const { token, headers, type } = await githubProvider.getCredentials({
        url: 'https://github.com/non-installed-org/some-repo',
      });

      expect(type).toEqual('app');
      expect(token).toEqual('public_installation_token');
      expect(headers).toEqual({
        Authorization: 'Bearer public_installation_token',
      });
    });

    it('should not use public access when normal installation credentials are available', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
            publicAccess: true,
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: {
              login: 'backstage',
            },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'normal_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      const { token, type } = await githubProvider.getCredentials({
        url: 'https://github.com/backstage/repo',
      });

      expect(type).toEqual('app');
      expect(token).toEqual('normal_token');
      // createInstallationAccessToken should only be called once for the normal flow
      expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(
        1,
      );
    });

    it('should fall back to configured token when public access fails', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
            allowedInstallationOwners: ['other-org'],
            publicAccess: true,
          },
        ],
        token: 'fallback_token',
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [],
      } as unknown as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      const { token, type } = await githubProvider.getCredentials({
        url: 'https://github.com/some-org/repo',
      });

      expect(type).toEqual('token');
      expect(token).toEqual('fallback_token');
    });

    it('should return undefined when public access is disabled and no installation exists', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
            allowedInstallationOwners: ['other-org'],
            // publicAccess is not set (defaults to false)
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: {
              login: 'other-org',
            },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      const { token, headers } = await githubProvider.getCredentials({
        url: 'https://github.com/some-org/repo',
      });

      expect(token).toBeUndefined();
      expect(headers).toBeUndefined();
    });

    it('should cache public access tokens separately from regular tokens', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
            allowedInstallationOwners: ['installed-org'],
            publicAccess: true,
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: {
              login: 'installed-org',
            },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValue({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'public_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      // First call for a public org
      await githubProvider.getCredentials({
        url: 'https://github.com/public-org/repo',
      });

      // Second call for the same public org should use cached token
      await githubProvider.getCredentials({
        url: 'https://github.com/public-org/repo',
      });

      // createInstallationAccessToken should only be called once due to caching
      expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledTimes(
        1,
      );
    });

    it('should drop the installations cache when a public access installation is no longer valid', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
            allowedInstallationOwners: ['installed-org'],
            publicAccess: true,
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: { etag: '1' },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: { login: 'installed-org' },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken
        .mockRejectedValueOnce(
          Object.assign(new Error('Gone'), { status: 410, name: 'HttpError' }),
        )
        .mockResolvedValueOnce({
          data: {
            expires_at: DateTime.local().plus({ hours: 1 }).toString(),
            token: 'public_access_token',
          },
        } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      // First call: stale public installation triggers 410.
      const firstResult = await githubProvider.getCredentials({
        url: 'https://github.com/some-public-org/some-repo',
      });
      // The 410 is not surfaced — the mux falls through and returns the
      // default (undefined) token, so type is 'token'.
      expect(firstResult.type).toEqual('token');

      // Second call should succeed after the installations cache was dropped
      // and re-fetched.
      const secondResult = await githubProvider.getCredentials({
        url: 'https://github.com/some-public-org/some-repo',
      });
      expect(secondResult.type).toEqual('app');
      expect(secondResult.token).toEqual('public_access_token');
      expect(octokit.apps.listInstallations).toHaveBeenCalledTimes(2);
    });

    it('should use public access with multiple apps when only one has publicAccess enabled', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
            allowedInstallationOwners: ['org-1'],
            // publicAccess not set, defaults to false
          },
          {
            appId: 2,
            privateKey: 'privateKey2',
            webhookSecret: '456',
            clientId: 'CLIENT_ID_2',
            clientSecret: 'CLIENT_SECRET_2',
            allowedInstallationOwners: ['org-2'],
            publicAccess: true,
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: {
              login: 'org-2',
            },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'public_access_from_app_2',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      const { token, type } = await githubProvider.getCredentials({
        url: 'https://github.com/unknown-org/repo',
      });

      expect(type).toEqual('app');
      expect(token).toEqual('public_access_from_app_2');
    });

    it('should not use an installation outside allowedInstallationOwners for the public access fallback', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'confidential',
            allowedInstallationOwners: ['allowed-org'],
            publicAccess: true,
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: {
              login: 'excluded-org',
            },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'excluded_installation_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      const { token, headers, type } = await githubProvider.getCredentials({
        url: 'https://github.com/excluded-org/repo',
      });

      expect(type).toEqual('token');
      expect(token).toBeUndefined();
      expect(headers).toBeUndefined();
      // No installation token may be minted from outside the allow list
      expect(octokit.apps.createInstallationAccessToken).not.toHaveBeenCalled();
    });

    it('should use an allowed installation for the public access fallback when earlier installations are excluded', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'confidential',
            allowedInstallationOwners: ['allowed-org'],
            publicAccess: true,
          },
        ],
      });

      octokit.apps.listInstallations.mockResolvedValue({
        headers: {
          etag: '123',
        },
        data: [
          {
            id: 1,
            repository_selection: 'all',
            account: {
              login: 'excluded-org',
            },
          },
          {
            id: 3,
            repository_selection: 'all',
            account: null,
          },
          {
            id: 2,
            repository_selection: 'all',
            account: {
              login: 'Allowed-Org',
            },
          },
        ],
      } as RestEndpointMethodTypes['apps']['listInstallations']['response']);

      octokit.apps.createInstallationAccessToken.mockResolvedValueOnce({
        data: {
          expires_at: DateTime.local().plus({ hours: 1 }).toString(),
          token: 'public_installation_token',
        },
      } as RestEndpointMethodTypes['apps']['createInstallationAccessToken']['response']);

      const { token, headers, type } = await githubProvider.getCredentials({
        url: 'https://github.com/excluded-org/repo',
      });

      expect(type).toEqual('app');
      expect(token).toEqual('public_installation_token');
      expect(headers).toEqual({ Authorization: `Bearer ${token}` });
      // The fallback must mint from the allowed installation, not from an
      // earlier excluded or account-less one
      expect(octokit.apps.createInstallationAccessToken).toHaveBeenCalledWith({
        installation_id: 2,
        headers: expect.anything(),
      });
    });
  });

  describe('bare host URL (no org/repo)', () => {
    it('should return app JWT when URL has no org or repo', async () => {
      const { token, headers, type } = await github.getCredentials({
        url: 'https://github.com',
      });

      expect(type).toEqual('app');
      expect(token).toEqual('mock-jwt-token');
      expect(headers).toEqual({
        Authorization: 'Bearer mock-jwt-token',
      });
    });

    it('should return app JWT with multiple apps configured', async () => {
      const multiAppProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [
          {
            appId: 1,
            privateKey: 'privateKey',
            webhookSecret: '123',
            clientId: 'CLIENT_ID',
            clientSecret: 'CLIENT_SECRET',
          },
          {
            appId: 2,
            privateKey: 'privateKey2',
            webhookSecret: '456',
            clientId: 'CLIENT_ID_2',
            clientSecret: 'CLIENT_SECRET_2',
          },
        ],
      });

      const { token, type } = await multiAppProvider.getCredentials({
        url: 'https://github.com',
      });

      expect(type).toEqual('app');
      expect(token).toBeDefined();
    });

    it('should fall back to configured token when no apps are configured and URL has no org', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
        apps: [],
        token: 'fallback_token',
      });

      const { token, type } = await githubProvider.getCredentials({
        url: 'https://github.com',
      });

      expect(type).toEqual('token');
      expect(token).toEqual('fallback_token');
    });

    it('should return undefined token when no apps and no token configured for bare host URL', async () => {
      const githubProvider = SingleInstanceGithubCredentialsProvider.create({
        host: 'github.com',
      });

      const { token, headers, type } = await githubProvider.getCredentials({
        url: 'https://github.com',
      });

      expect(type).toEqual('token');
      expect(token).toBeUndefined();
      expect(headers).toBeUndefined();
    });
  });
});
