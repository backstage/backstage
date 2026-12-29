/*
 * Copyright 2021 The Backstage Authors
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

jest.mock('@backstage/plugin-scaffolder-node', () => {
  return {
    ...jest.requireActual('@backstage/plugin-scaffolder-node'),
    addFiles: jest.fn(),
    cloneRepo: jest.fn(),
    commitAndPushBranch: jest.fn(),
    initRepoAndPush: jest.fn().mockResolvedValue({
      commitHash: '220f19cc36b551763d157f1b5e4a4b446165dbd6',
    }),
    commitAndPushRepo: jest.fn().mockResolvedValue({
      commitHash: '220f19cc36b551763d157f1b5e4a4b446165dbd6',
    }),
  };
});

import { createPublishBitbucketServerPullRequestAction } from './bitbucketServerPullRequest';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import {
  createMockDirectory,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import { ScmIntegrations } from '@backstage/integration';
import { ConfigReader } from '@backstage/config';
import {
  addFiles,
  cloneRepo,
  commitAndPushBranch,
} from '@backstage/plugin-scaffolder-node';
import { createMockActionContext } from '@backstage/plugin-scaffolder-node-test-utils';
import fs from 'fs-extra';
import { join as joinPath } from 'node:path';

describe('publish:bitbucketServer:pull-request', () => {
  const config = new ConfigReader({
    integrations: {
      bitbucketServer: [
        {
          host: 'hosted.bitbucket.com',
          token: 'thing',
          apiBaseUrl: 'https://hosted.bitbucket.com/rest/api/1.0',
        },
        {
          host: 'basic-auth.bitbucket.com',
          username: 'test-user',
          password: 'test-password',
          apiBaseUrl: 'https://basic-auth.bitbucket.com/rest/api/1.0',
        },
        {
          host: 'no-credentials.bitbucket.com',
        },
      ],
    },
  });

  const integrations = ScmIntegrations.fromConfig(config);
  const action = createPublishBitbucketServerPullRequestAction({
    integrations,
    config,
  });
  const mockContext = createMockActionContext({
    input: {
      repoUrl: 'hosted.bitbucket.com?project=project&repo=repo',
      title: 'Add Scaffolder actions for Bitbucket Server',
      description:
        'I just made a Pull Request that Add Scaffolder actions for Bitbucket Server',
      targetBranch: 'master',
      sourceBranch: 'develop',
    },
  });
  const responseOfBranches = {
    size: 3,
    limit: 25,
    isLastPage: true,
    values: [
      {
        id: 'refs/heads/master',
        displayId: 'master',
        type: 'BRANCH',
        latestCommit: 'b1041e3f9b071b3d5cacd6826b7549cd624418f1',
        latestChangeset: 'b1041e3f9b071b3d5cacd6826b7549cd624418f1',
        isDefault: true,
      },
      {
        id: 'refs/heads/develop',
        displayId: 'develop',
        type: 'BRANCH',
        latestCommit: '98e21148205367aeb11c25a52eaca3c2945253fa',
        latestChangeset: '98e21148205367aeb11c25a52eaca3c2945253fa',
        isDefault: false,
      },
      {
        id: 'refs/heads/develop-2',
        displayId: 'develop-2',
        type: 'BRANCH',
        latestCommit: 'b1041e3f9b071b3d5cacd6826b7549cd624418f1',
        latestChangeset: 'b1041e3f9b071b3d5cacd6826b7549cd624418f1',
        isDefault: false,
      },
    ],
    start: 0,
  };
  const responseOfDefaultBranch = {
    id: 'refs/heads/main',
    displayId: 'main',
    type: 'BRANCH',
    latestCommit: '1245346tsdfgdf',
    latestChangeset: 'wsdfgdh234',
    isDefault: true,
  };
  const responseOfPullRequests = {
    id: 19,
    version: 0,
    title: 'Test for bitbucket server pull-requests',
    description: 'Test for bitbucket server pull-requests',
    state: 'OPEN',
    open: true,
    closed: false,
    createdDate: 1684200289521,
    updatedDate: 1684200289521,
    fromRef: {
      id: 'refs/heads/develop',
      displayId: 'develop',
      latestCommit: '98e21148205367aeb11c25a52eaca3c2945253fa',
      type: 'BRANCH',
      repository: {
        slug: 'repo',
        id: 1812,
        name: 'repo',
        description: 'This is a test repo',
        hierarchyId: '1da8822903a9b11a27b8',
        scmId: 'git',
        state: 'AVAILABLE',
        statusMessage: 'Available',
        forkable: true,
        project: {},
        public: false,
        links: {},
      },
    },
    toRef: {
      id: 'refs/heads/master',
      displayId: 'master',
      latestCommit: 'b1041e3f9b071b3d5cacd6826b7549cd624418f1',
      type: 'BRANCH',
      repository: {
        slug: 'repo',
        id: 1812,
        name: 'repo',
        description: 'This is a test repo',
        hierarchyId: '1da8822903a9b11a27b8',
        scmId: 'git',
        state: 'AVAILABLE',
        statusMessage: 'Available',
        forkable: true,
        project: {},
        public: false,
        links: {},
      },
    },
    locked: false,
    author: {
      user: {
        name: 'test-user',
        emailAddress: 'test-user@sample.com',
        id: 2944,
        displayName: 'test-user',
        active: true,
        slug: 'test-user',
        type: 'NORMAL',
        links: {},
      },
      role: 'AUTHOR',
      approved: false,
      status: 'UNAPPROVED',
    },
    reviewers: [],
    participants: [],
    links: {
      self: [
        {
          href: 'https://hosted.bitbucket.com/projects/project/repos/repo/pull-requests/1',
        },
      ],
    },
  };
  const handlers = [
    http.get(
      'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/branches',
      () => {
        return HttpResponse.json(responseOfBranches);
      },
    ),
    http.get(
      'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/default-branch',
      () => {
        return HttpResponse.json(responseOfDefaultBranch);
      },
    ),
    http.post(
      'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/pull-requests',
      () => {
        return HttpResponse.json(responseOfPullRequests, { status: 201 });
      },
    ),
  ];

  const server = setupServer();
  registerMswTestHooks(server);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('should throw an error when the repoUrl is not well formed', async () => {
    await expect(
      action.handler({
        ...mockContext,
        input: {
          ...mockContext.input,
          repoUrl: 'hosted.bitbucket.com?repo=repo',
        },
      }),
    ).rejects.toThrow(/missing project/);

    await expect(
      action.handler({
        ...mockContext,
        input: {
          ...mockContext.input,
          repoUrl: 'hosted.bitbucket.com?project=project',
        },
      }),
    ).rejects.toThrow(/missing repo/);
  });

  it('should throw if there is no integration config provided', async () => {
    await expect(
      action.handler({
        ...mockContext,
        input: {
          ...mockContext.input,
          repoUrl: 'missing.com?project=project&repo=repo',
        },
      }),
    ).rejects.toThrow(/No matching integration configuration/);
  });

  it('should throw if there no credentials in the integration config that is returned', async () => {
    await expect(
      action.handler({
        ...mockContext,
        input: {
          ...mockContext.input,
          repoUrl: 'no-credentials.bitbucket.com?project=project&repo=repo',
        },
      }),
    ).rejects.toThrow(
      /Authorization has not been provided for no-credentials.bitbucket.com/,
    );
  });

  it('should call the correct APIs with token', async () => {
    expect.assertions(3);
    server.use(
      http.get(
        'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/branches',
        ({ request }) => {
          expect(request.headers.get('Authorization')).toBe('Bearer thing');
          return HttpResponse.json(responseOfBranches);
        },
      ),
      http.post(
        'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/pull-requests',
        ({ request }) => {
          expect(request.headers.get('Authorization')).toBe('Bearer thing');
          return HttpResponse.json(responseOfPullRequests, { status: 201 });
        },
      ),
    );

    await action.handler({
      ...mockContext,
      input: {
        ...mockContext.input,
        repoUrl: 'hosted.bitbucket.com?project=project&repo=repo',
      },
    });
  });

  it('should call the correct APIs with basic auth', async () => {
    expect.assertions(3);
    server.use(
      http.get(
        'https://basic-auth.bitbucket.com/rest/api/1.0/projects/project/repos/repo/branches',
        ({ request }) => {
          expect(request.headers.get('Authorization')).toBe(
            'Basic dGVzdC11c2VyOnRlc3QtcGFzc3dvcmQ=',
          );
          return HttpResponse.json(responseOfBranches);
        },
      ),
      http.post(
        'https://basic-auth.bitbucket.com/rest/api/1.0/projects/project/repos/repo/pull-requests',
        ({ request }) => {
          expect(request.headers.get('Authorization')).toBe(
            'Basic dGVzdC11c2VyOnRlc3QtcGFzc3dvcmQ=',
          );
          return HttpResponse.json(responseOfPullRequests, { status: 201 });
        },
      ),
    );

    await action.handler({
      ...mockContext,
      input: {
        ...mockContext.input,
        repoUrl: 'basic-auth.bitbucket.com?project=project&repo=repo',
      },
    });
  });

  it('should work if the token is provided through ctx.input', async () => {
    expect.assertions(3);
    const token = 'user-token';
    server.use(
      http.get(
        'https://no-credentials.bitbucket.com/rest/api/1.0/projects/project/repos/repo/branches',
        ({ request }) => {
          expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
          return HttpResponse.json(responseOfBranches);
        },
      ),
      http.post(
        'https://no-credentials.bitbucket.com/rest/api/1.0/projects/project/repos/repo/pull-requests',
        ({ request }) => {
          expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
          return HttpResponse.json(responseOfPullRequests, { status: 201 });
        },
      ),
    );

    await action.handler({
      ...mockContext,
      input: {
        ...mockContext.input,
        repoUrl: 'no-credentials.bitbucket.com?project=project&repo=repo',
        token: token,
      },
    });
  });

  it('should call outputs with the correct urls', async () => {
    server.use(...handlers);

    await action.handler(mockContext);

    expect(mockContext.output).toHaveBeenCalledWith(
      'pullRequestUrl',
      'https://hosted.bitbucket.com/projects/project/repos/repo/pull-requests/1',
    );
  });

  it('should throw an error when the target branch is not found', async () => {
    server.use(
      http.get(
        'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/branches',
        () => {
          return HttpResponse.json(responseOfBranches);
        },
      ),
    );

    await expect(
      action.handler({
        ...mockContext,
        input: {
          ...mockContext.input,
          repoUrl: 'hosted.bitbucket.com?project=project&repo=repo',
          targetBranch: 'non-existent-branch',
          sourceBranch: 'develop',
        },
      }),
    ).rejects.toThrow(
      /Target branch 'non-existent-branch' not found in repository project\/repo/,
    );
  });

  describe('when creating a source branch', () => {
    const mockDir = createMockDirectory();
    const workspacePath = mockDir.resolve('workspace');
    const tempDir = mockDir.resolve('temporary');
    const outsidePath = mockDir.resolve('outside');

    const setupSourceBranchHandlers = () => {
      server.use(
        http.get(
          'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/branches',
          ({ request }) => {
            const sourceBranch = new URL(request.url).searchParams.get(
              'filterText',
            );
            return HttpResponse.json({
              ...responseOfBranches,
              values:
                sourceBranch === 'new-branch' ? [] : responseOfBranches.values,
            });
          },
        ),
        http.post(
          'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/branches',
          () => HttpResponse.json(responseOfBranches.values[1]),
        ),
        http.post(
          'https://hosted.bitbucket.com/rest/api/1.0/projects/project/repos/repo/pull-requests',
          () => HttpResponse.json(responseOfPullRequests, { status: 201 }),
        ),
      );
    };

    const createContext = () => {
      const context = createMockActionContext({
        workspacePath,
        input: {
          ...mockContext.input,
          sourceBranch: 'new-branch',
        },
      });
      context.createTemporaryDirectory = jest.fn().mockResolvedValue(tempDir);
      return context;
    };

    afterEach(() => {
      mockDir.clear();
    });

    it('rejects a cloned repository with a conflicting symlink', async () => {
      mockDir.setContent({
        [workspacePath]: { nested: { 'file.txt': 'workspace content' } },
        [tempDir]: {},
        [outsidePath]: {},
      });
      jest.mocked(cloneRepo).mockImplementation(async ({ dir }) => {
        fs.symlinkSync(outsidePath, joinPath(dir, 'nested'));
      });
      setupSourceBranchHandlers();

      await expect(action.handler(createContext())).rejects.toThrow(
        /Cannot overwrite non-directory/,
      );

      expect(fs.existsSync(joinPath(outsidePath, 'file.txt'))).toBe(false);
      expect(addFiles).not.toHaveBeenCalled();
    });

    it('copies workspace files into a regular cloned directory', async () => {
      mockDir.setContent({
        [workspacePath]: { nested: { 'file.txt': 'workspace content' } },
        [tempDir]: {},
      });
      jest.mocked(cloneRepo).mockResolvedValue(undefined);
      jest.mocked(addFiles).mockResolvedValue(undefined);
      jest.mocked(commitAndPushBranch).mockResolvedValue({
        commitHash: '220f19cc36b551763d157f1b5e4a4b446165dbd6',
      });
      setupSourceBranchHandlers();

      await action.handler(createContext());

      expect(
        fs.readFileSync(joinPath(tempDir, 'nested', 'file.txt'), 'utf8'),
      ).toBe('workspace content');
      expect(commitAndPushBranch).toHaveBeenCalled();
    });

    it.each([
      [
        'https://api.bitbucket.com:8443/bitbucket/rest/api/1.0',
        'git.bitbucket.com:7990',
        'https://git.bitbucket.com:7990/bitbucket/scm/project/repo.git',
      ],
      [
        'https://hosted.bitbucket.com/bitbucket/rest/api/1.0/',
        'hosted.bitbucket.com',
        'https://hosted.bitbucket.com/bitbucket/scm/project/repo.git',
      ],
      [
        'https://hosted.bitbucket.com/bitbucket/rest/api/latest',
        'hosted.bitbucket.com',
        'https://hosted.bitbucket.com/bitbucket/scm/project/repo.git',
      ],
      [
        'http://hosted.bitbucket.com:7990/bitbucket/rest/api/2.0/',
        'hosted.bitbucket.com:7990',
        'http://hosted.bitbucket.com:7990/bitbucket/scm/project/repo.git',
      ],
      [
        'https://hosted.bitbucket.com/rest/api/1.0',
        'hosted.bitbucket.com',
        'https://hosted.bitbucket.com/scm/project/repo.git',
      ],
      [
        'http://hosted.bitbucket.com:7990/rest/api/latest/',
        'hosted.bitbucket.com:7990',
        'http://hosted.bitbucket.com:7990/scm/project/repo.git',
      ],
      [
        'https://api.bitbucket.com/proxy/bitbucket-api',
        'git.bitbucket.com',
        'https://git.bitbucket.com/scm/project/repo.git',
      ],
      [
        'https://hosted.bitbucket.com/bitbucket/rest/api/1.0/proxy',
        'hosted.bitbucket.com',
        'https://hosted.bitbucket.com/scm/project/repo.git',
      ],
    ])(
      'builds the git remote URL for %s',
      async (apiBaseUrl, host, remoteUrl) => {
        const urlConfig = new ConfigReader({
          integrations: {
            bitbucketServer: [{ host, token: 'thing', apiBaseUrl }],
          },
        });
        const urlIntegrations = ScmIntegrations.fromConfig(urlConfig);
        const urlAction = createPublishBitbucketServerPullRequestAction({
          integrations: urlIntegrations,
          config: urlConfig,
        });
        const normalizedApiBaseUrl =
          urlIntegrations.bitbucketServer.byHost(host)!.config.apiBaseUrl;
        mockDir.setContent({
          [workspacePath]: { nested: { 'file.txt': 'workspace content' } },
          [tempDir]: {},
        });
        jest.mocked(cloneRepo).mockResolvedValue(undefined);
        jest.mocked(addFiles).mockResolvedValue(undefined);
        jest.mocked(commitAndPushBranch).mockResolvedValue({
          commitHash: '220f19cc36b551763d157f1b5e4a4b446165dbd6',
        });
        server.use(
          http.get(
            `${normalizedApiBaseUrl}/projects/project/repos/repo/branches`,
            ({ request }) => {
              const sourceBranch = new URL(request.url).searchParams.get(
                'filterText',
              );
              return HttpResponse.json({
                ...responseOfBranches,
                values:
                  sourceBranch === 'new-branch'
                    ? []
                    : responseOfBranches.values,
              });
            },
          ),
          http.post(
            `${normalizedApiBaseUrl}/projects/project/repos/repo/branches`,
            () => HttpResponse.json(responseOfBranches.values[1]),
          ),
          http.post(
            `${normalizedApiBaseUrl}/projects/project/repos/repo/pull-requests`,
            () => HttpResponse.json(responseOfPullRequests, { status: 201 }),
          ),
        );

        const context = createContext();
        context.input.repoUrl = `${host}?project=project&repo=repo`;

        await urlAction.handler(context);

        expect(cloneRepo).toHaveBeenCalledWith(
          expect.objectContaining({
            url: remoteUrl,
          }),
        );
        expect(commitAndPushBranch).toHaveBeenCalled();
      },
    );
  });
});
