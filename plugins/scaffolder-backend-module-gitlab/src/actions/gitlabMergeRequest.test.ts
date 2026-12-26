/*
 * Copyright 2022 The Backstage Authors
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

import { ConfigReader } from '@backstage/config';
import { ScmIntegrations } from '@backstage/integration';
import { TemplateAction } from '@backstage/plugin-scaffolder-node';
import { createPublishGitlabMergeRequestAction } from './gitlabMergeRequest';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { createMockActionContext } from '@backstage/plugin-scaffolder-node-test-utils';

const mockGitlabClient = {
  Namespaces: {
    show: jest.fn(),
  },
  Branches: {
    create: jest.fn(),
    show: jest.fn(async (_repoID: string | number, name: string) => {
      if (['main', 'existing-branch'].includes(name)) {
        return {
          name,
          merged: name === 'main',
          protected: name === 'main',
          default: name === 'main',
          developers_can_push: name !== 'main',
          developers_can_merge: name !== 'main',
          can_push: name !== 'main',
          web_url: `https://foo.bar.baz/owner/repo/-/tree/${name}`,
          commit: { message: 'last change' },
        };
      }
      throw new Error(`Unknown branch ${name}`, {
        cause: { response: { status: 404 } },
      });
    }),
  },
  Commits: {
    create: jest.fn(() => ({ id: 'mockId' })),
  },
  MergeRequests: {
    create: jest.fn(async (repoId: string) => {
      if (repoId === 'owner/repo-without-approval-rule-license') {
        return {
          iid: 6,
        };
      }
      if (repoId === 'owner/repo-without-approvals') {
        return {
          iid: 5,
        };
      }
      return {
        default_branch: 'main',
        iid: 4,
      };
    }),
    show: jest.fn(async (repoId: string, iid: number) => {
      if (repoId === 'owner/repo-without-approval-rule-license' && iid === 6) {
        return {
          iid: 6,
        };
      }
      if (repoId === 'owner/repo' && iid === 4) {
        return {
          iid: 4,
        };
      } else if (repoId === 'owner/repo-without-approvals' && iid === 5) {
        return {
          iid: 5,
        };
      }
      return {
        default_branch: 'main',
      };
    }),
    edit: jest.fn(async (_: any) => {
      return {
        default_branch: 'main',
      };
    }),
    merge: jest.fn(async () => ({})),
    all: jest.fn(async (options: { source_branch?: string }) => {
      if (options.source_branch !== 'existing-branch') {
        return [];
      }
      return [
        {
          iid: 4,
          web_url: 'https://foo.bar.baz/owner/repo/-/merge_requests/4',
        },
      ];
    }),
  },
  MergeRequestApprovals: {
    allApprovalRules: jest.fn(
      async (repoId: string, options: { mergerequestIId: number }) => {
        if (
          repoId === 'owner/repo-without-approvals' &&
          options.mergerequestIId === 5
        ) {
          return [];
        }
        if (
          repoId === 'owner/repo-without-approval-rule-license' &&
          options.mergerequestIId === 6
        ) {
          throw new Error('Not Found', {
            cause: {
              description: '404 Not found',
            },
          });
        }
        return [
          {
            id: 123,
            name: 'rule1',
            rule_type: 'regular',
            eligible_approvers: [
              {
                id: 234,
                username: 'Bob Vance',
              },
              {
                id: 345,
                username: 'Dina Fox',
              },
            ],
            approvals_required: 1,
            users: [],
            contains_hidden_groups: false,
            report_type: null,
            section: null,
            source_rule: { approvals_required: 1 },
            overridden: false,
          },
          {
            id: 456,
            name: 'All Members',
            rule_type: 'any_approver',
            eligible_approvers: [],
            approvals_required: 1,
            users: [],
            groups: [],
            contains_hidden_groups: false,
            report_type: null,
            section: null,
            source_rule: { approvals_required: 1 },
            overridden: false,
          },
        ];
      },
    ),
  },
  Projects: {
    create: jest.fn(),
    show: jest.fn(async (_: any) => {
      return {
        default_branch: 'main',
      };
    }),
  },
  Users: {
    all: jest.fn(async (userOptions: { username: string }) => {
      switch (userOptions.username) {
        case 'John Smith':
          return [
            {
              id: 123,
            },
          ];
        case 'Bob Vance':
          return [
            {
              id: 234,
            },
          ];
        case 'Jane Doe':
          return [
            {
              id: 456,
            },
          ];
        default:
          throw new Error('user does not exist');
      }
    }),
  },
  Repositories: {
    allRepositoryTrees: jest.fn(
      async (
        repoID: string | number,
        options: { ref: string; recursive: boolean; path: string | undefined },
      ) => {
        if (repoID !== 'owner/repo') throw new Error('repo does not exist');
        if (options.recursive === false) throw new Error('malformed options');
        else {
          return [
            {
              // `git hash-object` of this entry's contents ('foo-bar-baz'), which is what
              // GitLab returns here and what getFileAction compares against.
              id: '6463ca9e2f99a4e9b97e1e9e24e752b52228ccef',
              name: 'auto.txt',
              type: 'blob',
              path: 'source/auto.txt',
              mode: '040000',
            },
          ];
        }
      },
    ),
  },
  RepositoryFiles: {
    show: jest.fn(
      async (repoID: string | number, filePath: string, ref: string) => {
        if (repoID !== 'owner/repo') throw new Error('repo does not exist');
        if (!['source/auto.txt', 'source/unchanged.txt'].includes(filePath)) {
          throw new Error('filePath does not exist', {
            cause: { response: { status: 404 } },
          });
        }
        return {
          file_name:
            filePath === 'source/auto.txt' ? 'auto.txt' : 'unchanged.txt',
          file_path: filePath,
          size: 11,
          encoding: 'base64',
          content: 'Zm9vLWJhci1iYXo=',
          content_sha256:
            '269dce1a5bb90188b2d9cf542a7c30e410c7d8251e34a97bfea56062df51ae23',
          ref,
          blob_id: '6463ca9e2f99a4e9b97e1e9e24e752b52228ccef',
          commit_id: 'd5a3ff139356ce33e37e73add446f16869741b50',
          last_commit_id: '570e7b2abdd848b95f2f578043fc23bd6f6fd24d',
        };
      },
    ),
  },
};

jest.mock('@gitbeaker/rest', () => ({
  Gitlab: class {
    constructor() {
      return mockGitlabClient;
    }
  },
}));

describe('createGitLabMergeRequest', () => {
  let instance: TemplateAction<any, any, 'v2'>;

  const mockDir = createMockDirectory();
  const workspacePath = mockDir.resolve('workspace');

  beforeEach(() => {
    jest.clearAllMocks();

    mockDir.clear();

    const config = new ConfigReader({
      integrations: {
        gitlab: [
          {
            host: 'gitlab.com',
            token: 'token',
            apiBaseUrl: 'https://api.gitlab.com',
          },
          {
            host: 'hosted.gitlab.com',
            apiBaseUrl: 'https://api.hosted.gitlab.com',
          },
        ],
      },
    });

    const integrations = ScmIntegrations.fromConfig(config);
    instance = createPublishGitlabMergeRequestAction({ integrations });
  });

  describe('targetPath validation', () => {
    it('rejects targetPath that escapes the repository subdirectory', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'some-branch',
        description: 'Create my new MR',
        targetPath: 'services/..',
      };
      const ctx = createMockActionContext({ input, workspacePath });

      await expect(instance.handler(ctx)).rejects.toThrow(
        "Invalid targetPath 'services/..'",
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
    });

    it('rejects absolute and parent-directory targetPath', async () => {
      for (const targetPath of ['..', '/etc', 'a/../../b']) {
        const input = {
          repoUrl: 'gitlab.com?repo=repo&owner=owner',
          title: 'Create my new MR',
          branchName: 'some-branch',
          description: 'Create my new MR',
          targetPath,
        };
        const ctx = createMockActionContext({ input, workspacePath });
        await expect(instance.handler(ctx)).rejects.toThrow(/targetPath/);
      }
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
    });
  });

  describe('createGitLabMergeRequestWithSpecifiedTargetBranch', () => {
    it('removeSourceBranch is false by default when not passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        targetBranchName: 'test',
        description: 'This MR is really good',
        targetPath: 'Subdirectory',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });
      const ctx = createMockActionContext({
        input,
        workspacePath,
      });
      await instance.handler(ctx);

      expect(mockGitlabClient.Projects.show).not.toHaveBeenCalled();
      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'test',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'test',
        'Create my new MR',
        { description: 'This MR is really good', removeSourceBranch: false },
      );
      expect(ctx.output).toHaveBeenCalledWith('targetBranchName', 'test');
    });
  });

  describe('createGitLabMergeRequestWithoutRemoveBranch', () => {
    it('removeSourceBranch is false by default when not passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This MR is really good',
        targetPath: 'Subdirectory',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Projects.show).toHaveBeenCalledWith('owner/repo');
      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        { description: 'This MR is really good', removeSourceBranch: false },
      );
      expect(ctx.output).toHaveBeenCalledWith('targetBranchName', 'main');
    });
  });

  describe('createGitLabMergeRequestWithRemoveBranch', () => {
    it('removeSourceBranch is true when true is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        removeSourceBranch: true,
        targetPath: 'Subdirectory',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        { description: 'MR description', removeSourceBranch: true },
      );
    });

    it('removeSourceBranch is false when false is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'other MR description',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'other MR description',
          removeSourceBranch: false,
        },
      );
    });
  });

  describe('createGitLabMergeRequestWithSquash', () => {
    it('squash is passed through when true is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This MR is really good',
        targetBranchName: 'test',
        squash: true,
        targetPath: 'Subdirectory',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'test',
        'Create my new MR',
        {
          description: 'This MR is really good',
          removeSourceBranch: false,
          squash: true,
        },
      );
    });

    it('squash is passed through when false is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This MR is really good',
        targetBranchName: 'test',
        squash: false,
        targetPath: 'Subdirectory',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'test',
        'Create my new MR',
        {
          description: 'This MR is really good',
          removeSourceBranch: false,
          squash: false,
        },
      );
    });

    it('squash is not passed to the API when not passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This MR is really good',
        targetBranchName: 'test',
        targetPath: 'Subdirectory',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.MergeRequests.create.mock.calls).toStrictEqual([
        [
          'owner/repo',
          'new-mr',
          'test',
          'Create my new MR',
          {
            description: 'This MR is really good',
            removeSourceBranch: false,
            assigneeId: undefined,
            reviewerIds: undefined,
            labels: undefined,
          },
        ],
      ]);
    });
  });

  describe('createGitLabMergeRequestWithAssignee', () => {
    it('assignee is set correctly when a valid assignee username is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        assignee: 'John Smith',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
          assigneeId: 123,
        },
      );
    });

    it('assignee is not set when a valid assignee username is not passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        assignee: 'John Doe',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
          assigneeId: undefined,
        },
      );
    });
  });
  describe('createGitLabMergeRequestWithoutAssignee', () => {
    it('merge request is successfully created without an assignee when assignee username is not passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
        },
      );
    });

    it('merge request is successfully created without an assignee when assignee is not found in Gitlab', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        assignee: 'Unknown',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
        },
      );
    });

    it('use workspacePath as default when no sourcePath or targetPath is specified', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This MR is really good',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        expect.arrayContaining([
          {
            action: 'create',
            filePath: 'irrelevant/bar.txt',
            encoding: 'base64',
            content: 'Tm90aGluZyB0byBzZWUgaGVyZQ==',
            execute_filemode: false,
          },
          {
            action: 'create',
            filePath: 'source/foo.txt',
            encoding: 'base64',
            content: 'SGVsbG8gdGhlcmUh',
            execute_filemode: false,
          },
        ]),
      );
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This MR is really good',
          removeSourceBranch: false,
        },
      );
    });
  });

  describe('createGitlabMergeRequestWithReviewers', () => {
    it('no dedicated reviewers are set when a no reviewer are passed in options but mr approval reviewers are set when flag activated', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        assignee: 'John Smith',
        assignReviewersFromApprovalRules: true,
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
          assigneeId: 123,
        },
      );
      expect(
        mockGitlabClient.MergeRequestApprovals.allApprovalRules,
      ).toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.edit).toHaveBeenCalledWith(
        'owner/repo',
        4,
        {
          reviewerIds: [234, 345], // Approval Rule Members
        },
      );
    });

    it('reviewer is set correctly when a valid reviewer username is passed in options in combination with MR approval rules', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        assignee: 'John Smith',
        reviewers: ['Jane Doe', 'Bob Vance'],
        assignReviewersFromApprovalRules: true,
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
          assigneeId: 123,
          reviewerIds: [456, 234], // Jane Doe and Bob Vance
        },
      );
      expect(
        mockGitlabClient.MergeRequestApprovals.allApprovalRules,
      ).toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.edit).toHaveBeenCalledWith(
        'owner/repo',
        4,
        {
          reviewerIds: [234, 345, 456], // Approval Rule Members + Jane Doe (individual reviewer) but no duplicates (Bob Vance)
        },
      );
    });

    it('reviewer is set correctly when a valid reviewer username is passed in options in combination with deactivated approval rules', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        assignee: 'John Smith',
        reviewers: ['Jane Doe', 'Bob Vance'],
        assignReviewersFromApprovalRules: false,
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
          assigneeId: 123,
          reviewerIds: [456, 234], // Jane Doe and Bob Vance
        },
      );
      expect(
        mockGitlabClient.MergeRequestApprovals.allApprovalRules,
      ).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.edit).not.toHaveBeenCalled();
    });

    it('reviewer is set correctly when a valid reviewer username is passed in options and no MR rules exist and approval rules are activated', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo-without-approvals&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        assignee: 'John Smith',
        reviewers: ['Jane Doe', 'Bob Vance'],
        assignReviewersFromApprovalRules: true,
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo-without-approvals',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo-without-approvals',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
          assigneeId: 123,
          reviewerIds: [456, 234], // Jane Doe and Bob Vance
        },
      );
      expect(
        mockGitlabClient.MergeRequestApprovals.allApprovalRules,
      ).toHaveBeenCalledWith('owner/repo-without-approvals', {
        mergerequestIId: 5,
      });
      expect(mockGitlabClient.MergeRequests.edit).not.toHaveBeenCalled();
    });

    it('reviewer is set correctly when a valid reviewer username is passed in options and MR rules are not included in the Gitlab license (404)', async () => {
      const input = {
        repoUrl:
          'gitlab.com?repo=repo-without-approval-rule-license&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        assignee: 'John Smith',
        reviewers: ['Jane Doe', 'Bob Vance'],
        assignReviewersFromApprovalRules: true,
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      ctx.logger.warn = jest.fn();
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo-without-approval-rule-license',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo-without-approval-rule-license',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
          assigneeId: 123,
          reviewerIds: [456, 234], // Jane Doe and Bob Vance
        },
      );
      expect(
        mockGitlabClient.MergeRequestApprovals.allApprovalRules,
      ).toHaveBeenCalledWith('owner/repo-without-approval-rule-license', {
        mergerequestIId: 6,
      });
      expect(mockGitlabClient.MergeRequests.edit).not.toHaveBeenCalled();
      expect(ctx.logger.warn).toHaveBeenCalledWith(
        'Failed to retrieve approval rules for MR 6: Error: Not Found. Proceeding with MR creation without reviewers from approval rules.',
      );
      expect(ctx.output).toHaveBeenCalledWith('targetBranchName', 'main'); // This ensures that the MR scaffolder step finishes successfully and all errors are caught.
    });

    it('assignee is not set when a valid assignee username is not passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This is an important change',
        removeSourceBranch: false,
        targetPath: 'Subdirectory',
        reviewers: ['John Doe'],
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This is an important change',
          removeSourceBranch: false,
          assigneeId: undefined,
          reviewerIds: [],
        },
      );
    });
  });

  describe('createGitLabMergeRequestWithoutCommitAction', () => {
    it('default commitAction is auto', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'This MR is really good',
        targetPath: 'source',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!', 'auto.txt': 'File exist' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        expect.arrayContaining([
          {
            action: 'update',
            filePath: 'source/auto.txt',
            content: 'RmlsZSBleGlzdA==',
            encoding: 'base64',
            execute_filemode: false,
          },
          {
            action: 'create',
            filePath: 'source/foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ]),
      );
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'This MR is really good',
          removeSourceBranch: false,
        },
      );
    });
  });

  describe('createGitLabMergeRequestWithCommitAction', () => {
    it('commitAction is create when create is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'create',
        targetPath: 'source',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        [
          {
            action: 'create',
            filePath: 'source/foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ],
      );
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
        },
      );
    });

    it('commitAction is update when update is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'update',
        targetPath: 'source',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        [
          {
            action: 'update',
            filePath: 'source/foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ],
      );
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
        },
      );
    });

    it('commitAction is auto when auto is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'auto',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!', 'auto.txt': 'File exist' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        expect.arrayContaining([
          {
            action: 'update',
            filePath: 'source/auto.txt',
            content: 'RmlsZSBleGlzdA==',
            encoding: 'base64',
            execute_filemode: false,
          },
          {
            action: 'create',
            filePath: 'source/foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ]),
      );
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
        },
      );
    });

    it('commitAction is auto when auto is passed in options with targetPath', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'auto',
        targetPath: 'source',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!', 'auto.txt': 'File exist' },
          irrelevant: {},
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        expect.arrayContaining([
          {
            action: 'update',
            filePath: 'source/auto.txt',
            content: 'RmlsZSBleGlzdA==',
            encoding: 'base64',
            execute_filemode: false,
          },
          {
            action: 'create',
            filePath: 'source/foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ]),
      );
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
        },
      );
    });

    it('commitAction is delete when delete is passed in options', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'other MR description',
        commitAction: 'delete',
        targetPath: 'source',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        [
          {
            action: 'delete',
            filePath: 'source/foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ],
      );
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'other MR description',
          removeSourceBranch: false,
        },
      );
    });
    it('commitAction skip skips commit', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'skip',
      };
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
        },
      );
    });
    it('commitAction skip reuses existing branch', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'existing-branch',
        description: 'MR description',
        commitAction: 'skip',
      };
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.show).toHaveBeenCalledWith(
        'owner/repo',
        'existing-branch',
      );
      expect(mockGitlabClient.Branches.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'existing-branch',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
        },
      );
    });
    it('commitAction auto skips unmodified files', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'auto',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!', 'auto.txt': 'foo-bar-baz' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        [
          {
            action: 'create',
            filePath: 'source/foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ],
      );
      // The unmodified file is recognised from the tree listing alone.
      expect(mockGitlabClient.RepositoryFiles.show).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
        },
      );
    });

    it('commitAction auto skips branch and MR creation when all files are unmodified and branch does not exist', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'auto',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'auto.txt': 'foo-bar-baz' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.show).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
      );
      expect(mockGitlabClient.Branches.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).not.toHaveBeenCalled();
      expect(ctx.output).toHaveBeenCalledWith('projectid', 'owner/repo');
      expect(ctx.output).toHaveBeenCalledWith('targetBranchName', 'main');
      expect(ctx.output).toHaveBeenCalledWith('projectPath', 'owner/repo');
      expect(ctx.output).not.toHaveBeenCalledWith(
        'mergeRequestUrl',
        expect.anything(),
      );
    });

    it('omitted commitAction skips branch and MR creation when all files are unmodified and branch does not exist', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        targetPath: 'source',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'auto.txt': 'foo-bar-baz' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.show).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
      );
      expect(mockGitlabClient.Branches.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).not.toHaveBeenCalled();
      expect(ctx.output).not.toHaveBeenCalledWith(
        'mergeRequestUrl',
        expect.anything(),
      );
    });

    it('commitAction auto reuses an existing branch when all files are unmodified', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'existing-branch',
        description: 'MR description',
        commitAction: 'auto',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'auto.txt': 'foo-bar-baz' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.show).toHaveBeenCalledWith(
        'owner/repo',
        'existing-branch',
      );
      expect(mockGitlabClient.Branches.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'existing-branch',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
        },
      );
    });

    it('commitAction auto restores checkpointed MR output on recovery even when files now match target branch', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'auto',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'auto.txt': 'foo-bar-baz' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      ctx.checkpoint = (async (opts: { key: string; fn: () => unknown }) => {
        if (opts.key === 'ensure.branch.owner/repo.new-mr') {
          return 'new-mr';
        }
        if (opts.key === 'create.mr.owner/repo.new-mr') {
          return {
            mrId: 4,
            mrWebUrl: 'https://foo.bar.baz/owner/repo/-/merge_requests/4',
          };
        }
        return opts.fn();
      }) as typeof ctx.checkpoint;

      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.show).not.toHaveBeenCalled();
      expect(mockGitlabClient.Branches.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).not.toHaveBeenCalled();
      expect(ctx.output).toHaveBeenCalledWith(
        'mergeRequestUrl',
        'https://foo.bar.baz/owner/repo/-/merge_requests/4',
      );
    });

    it('commitAction auto propagates non-404 branch lookup failures instead of skipping', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'auto',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'auto.txt': 'foo-bar-baz' },
        },
      });
      mockGitlabClient.Branches.show.mockRejectedValueOnce(
        new Error('Internal Server Error', {
          cause: { response: { status: 500 } },
        }),
      );

      const ctx = createMockActionContext({ input, workspacePath });
      await expect(instance.handler(ctx)).rejects.toThrow(
        "Failed to check status of branch 'new-mr'",
      );

      expect(mockGitlabClient.Branches.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).not.toHaveBeenCalled();
    });

    it('commitAction auto skips MR creation when recovering from a persisted no-op checkpoint', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'auto',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'auto.txt': 'foo-bar-baz' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });
      ctx.checkpoint = (async (opts: { key: string; fn: () => unknown }) => {
        if (opts.key === 'ensure.branch.owner/repo.new-mr') {
          return { skipped: true };
        }
        return opts.fn();
      }) as typeof ctx.checkpoint;

      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.show).not.toHaveBeenCalled();
      expect(mockGitlabClient.Branches.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).not.toHaveBeenCalled();
      expect(ctx.output).not.toHaveBeenCalledWith(
        'mergeRequestUrl',
        expect.anything(),
      );
    });

    describe('when the repository tree listing fails', () => {
      beforeEach(() => {
        const timeoutError = new Error('Query timeout was reached');
        timeoutError.name = 'GitbeakerTimeoutError';
        mockGitlabClient.Repositories.allRepositoryTrees.mockRejectedValueOnce(
          timeoutError,
        );
      });

      it('checks each file and skips files with unchanged content', async () => {
        const input = {
          repoUrl: 'gitlab.com?repo=repo&owner=owner',
          title: 'Create my new MR',
          branchName: 'new-mr',
          description: 'MR description',
          commitAction: 'auto',
          targetPath: 'source',
        };
        mockDir.setContent({
          [workspacePath]: {
            source: {
              'auto.txt': 'File exist',
              'foo.txt': 'Hello there!',
              'unchanged.txt': 'foo-bar-baz',
            },
          },
        });

        const ctx = createMockActionContext({ input, workspacePath });
        await instance.handler(ctx);

        expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
          'owner/repo',
          'new-mr',
          'Create my new MR',
          expect.arrayContaining([
            {
              action: 'update',
              filePath: 'source/auto.txt',
              content: 'RmlsZSBleGlzdA==',
              encoding: 'base64',
              execute_filemode: false,
            },
            {
              action: 'create',
              filePath: 'source/foo.txt',
              content: 'SGVsbG8gdGhlcmUh',
              encoding: 'base64',
              execute_filemode: false,
            },
          ]),
        );
        expect(mockGitlabClient.RepositoryFiles.show).toHaveBeenCalledTimes(3);
        expect(mockGitlabClient.RepositoryFiles.show).toHaveBeenCalledWith(
          'owner/repo',
          'source/auto.txt',
          'main',
        );
        expect(mockGitlabClient.RepositoryFiles.show).toHaveBeenCalledWith(
          'owner/repo',
          'source/foo.txt',
          'main',
        );
        expect(mockGitlabClient.RepositoryFiles.show).toHaveBeenCalledWith(
          'owner/repo',
          'source/unchanged.txt',
          'main',
        );
        expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
          'owner/repo',
          'new-mr',
          'Create my new MR',
          expect.not.arrayContaining([
            expect.objectContaining({ filePath: 'source/unchanged.txt' }),
          ]),
        );
      });

      it('does not commit if an individual file check fails', async () => {
        const input = {
          repoUrl: 'gitlab.com?repo=repo&owner=owner',
          title: 'Create my new MR',
          branchName: 'new-mr',
          description: 'MR description',
          commitAction: 'auto',
        };
        mockDir.setContent({
          [workspacePath]: {
            'foo.txt': 'Hello there!',
          },
        });
        mockGitlabClient.RepositoryFiles.show.mockRejectedValueOnce(
          new Error('Internal Server Error', {
            cause: { response: { status: 500 } },
          }),
        );

        const ctx = createMockActionContext({ input, workspacePath });
        await expect(instance.handler(ctx)).rejects.toThrow(
          'Internal Server Error',
        );
        expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      });
    });

    it('creates all files when the repository tree listing returns 404', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'auto',
        targetPath: 'source',
      };
      mockDir.setContent({
        [workspacePath]: {
          source: { 'auto.txt': 'File exist', 'foo.txt': 'Hello there!' },
        },
      });
      mockGitlabClient.Repositories.allRepositoryTrees.mockRejectedValueOnce(
        new Error('Not Found', { cause: { response: { status: 404 } } }),
      );

      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        expect.arrayContaining([
          expect.objectContaining({
            action: 'create',
            filePath: 'source/auto.txt',
          }),
          expect.objectContaining({
            action: 'create',
            filePath: 'source/foo.txt',
          }),
        ]),
      );
      expect(mockGitlabClient.RepositoryFiles.show).not.toHaveBeenCalled();
    });
  });

  describe('with sourcePath', () => {
    it('creates a Merge Request with only relevant files', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        sourcePath: 'source',
        commitAction: 'create',
      };

      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });

      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        [
          {
            action: 'create',
            filePath: 'foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ],
      );
    });

    it('creates a Merge Request with only relevant files placed under different targetPath', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        sourcePath: 'source',
        targetPath: 'target',
        commitAction: 'create',
      };

      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
          irrelevant: { 'bar.txt': 'Nothing to see here' },
        },
      });

      const ctx = createMockActionContext({ input, workspacePath });

      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'Create my new MR',
        [
          {
            action: 'create',
            filePath: 'target/foo.txt',
            content: 'SGVsbG8gdGhlcmUh',
            encoding: 'base64',
            execute_filemode: false,
          },
        ],
      );
    });

    it('should not allow to use files outside of the workspace', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        sourcePath: '../../test',
        commitAction: 'create',
      };

      const ctx = createMockActionContext({ input, workspacePath });

      await expect(instance.handler(ctx)).rejects.toThrow(
        'Relative path is not allowed to refer to a directory outside its parent',
      );
    });
  });
  describe('with labels', () => {
    it('handles single label', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'skip',
        labels: 'single-label',
      };
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
          labels: 'single-label',
        },
      );
    });
    it('handles array of labels', async () => {
      const input = {
        repoUrl: 'gitlab.com?repo=repo&owner=owner',
        title: 'Create my new MR',
        branchName: 'new-mr',
        description: 'MR description',
        commitAction: 'skip',
        labels: ['foo', 'bar', 'baz'],
      };
      const ctx = createMockActionContext({ input, workspacePath });
      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
      );
      expect(mockGitlabClient.Commits.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Create my new MR',
        {
          description: 'MR description',
          removeSourceBranch: false,
          labels: ['foo', 'bar', 'baz'],
        },
      );
    });
  });

  describe('autoMerge', () => {
    const baseInput = {
      repoUrl: 'gitlab.com?repo=repo&owner=owner',
      title: 'Auto-merge MR',
      branchName: 'new-mr',
      targetBranchName: 'main',
      description: 'Will auto-merge',
    };

    beforeEach(() => {
      mockDir.setContent({
        [workspacePath]: {
          source: { 'foo.txt': 'Hello there!' },
        },
      });
    });

    it('calls MergeRequests.merge with autoMerge:true when autoMerge input is true', async () => {
      const ctx = createMockActionContext({
        input: { ...baseInput, autoMerge: true },
        workspacePath,
      });
      await instance.handler(ctx);

      expect(mockGitlabClient.MergeRequests.merge).toHaveBeenCalledWith(
        'owner/repo',
        4, // iid returned by the create mock for 'owner/repo'
        { autoMerge: true },
      );
    });

    it('does not call MergeRequests.merge when autoMerge is false', async () => {
      const ctx = createMockActionContext({
        input: { ...baseInput, autoMerge: false },
        workspacePath,
      });
      await instance.handler(ctx);

      expect(mockGitlabClient.MergeRequests.merge).not.toHaveBeenCalled();
    });

    it('does not call MergeRequests.merge when autoMerge is omitted', async () => {
      const ctx = createMockActionContext({
        input: baseInput,
        workspacePath,
      });
      await instance.handler(ctx);

      expect(mockGitlabClient.MergeRequests.merge).not.toHaveBeenCalled();
    });

    it('passes squash to MergeRequests.create and enables autoMerge when both squash and autoMerge are true', async () => {
      const ctx = createMockActionContext({
        input: { ...baseInput, squash: true, autoMerge: true },
        workspacePath,
      });
      await instance.handler(ctx);

      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'new-mr',
        'main',
        'Auto-merge MR',
        {
          description: 'Will auto-merge',
          removeSourceBranch: false,
          squash: true,
        },
      );
      expect(mockGitlabClient.MergeRequests.merge).toHaveBeenCalledWith(
        'owner/repo',
        4,
        { autoMerge: true },
      );
    });
  });

  describe('when the branch already exists', () => {
    const input = {
      repoUrl: 'gitlab.com?repo=repo&owner=owner',
      title: 'Create my new MR',
      branchName: 'existing-branch',
      description: 'This MR is really good',
    };

    beforeEach(() => {
      mockDir.setContent({
        [workspacePath]: { 'foo.txt': 'Hello there!' },
      });
    });

    it('fails when the branch and a merge request for it already exist', async () => {
      const ctx = createMockActionContext({ input, workspacePath });

      await expect(instance.handler(ctx)).rejects.toThrow(
        'The branch creation failed because the branch already exists at: https://foo.bar.baz/owner/repo/-/tree/existing-branch. Additionally, there is a Merge Request for this branch: https://foo.bar.baz/owner/repo/-/merge_requests/4',
      );
    });

    it('skips the branch handling that a previous attempt already checkpointed', async () => {
      const ctx = createMockActionContext({ input, workspacePath });
      // A task that already created the branch on its first attempt: the checkpoint
      // returns the stored value instead of running the callback again.
      ctx.checkpoint = (async (opts: { key: string; fn: () => unknown }) =>
        opts.key === 'ensure.branch.owner/repo.existing-branch'
          ? opts.key
          : opts.fn()) as typeof ctx.checkpoint;

      await instance.handler(ctx);

      expect(mockGitlabClient.Branches.show).not.toHaveBeenCalled();
      expect(mockGitlabClient.Branches.create).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.all).not.toHaveBeenCalled();
      expect(mockGitlabClient.MergeRequests.create).toHaveBeenCalledWith(
        'owner/repo',
        'existing-branch',
        'main',
        'Create my new MR',
        { description: 'This MR is really good', removeSourceBranch: false },
      );
      expect(ctx.output).toHaveBeenCalledWith('projectid', 'owner/repo');
    });
  });
});
