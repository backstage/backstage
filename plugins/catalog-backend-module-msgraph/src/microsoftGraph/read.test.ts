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

import {
  GroupEntity,
  stringifyEntityRef,
  UserEntity,
} from '@backstage/catalog-model';
import merge from 'lodash/merge';
import { GroupMember, MicrosoftGraphClient } from './client';
import {
  readMicrosoftGraphGroups,
  readMicrosoftGraphOrg,
  readMicrosoftGraphOrganization,
  readMicrosoftGraphUsers,
  readMicrosoftGraphUsersInGroups,
  resolveRelations,
} from './read';
import { mockServices } from '@backstage/backend-test-utils';
import { defaultGroupTransformer } from './defaultTransformers';

function user(data: Partial<UserEntity>): UserEntity {
  return merge(
    {},
    {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'User',
      metadata: { name: 'name' },
      spec: { profile: {}, memberOf: [] },
    } as UserEntity,
    data,
  );
}

function group(data: Partial<GroupEntity>): GroupEntity {
  return merge(
    {},
    {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Group',
      metadata: {
        name: 'name',
      },
      spec: {
        children: [],
        type: 'team',
      },
    } as GroupEntity,
    data,
  );
}

describe('read microsoft graph', () => {
  const client: jest.Mocked<MicrosoftGraphClient> = {
    getUsers: jest.fn(),
    getGroups: jest.fn(),
    getGroupMembers: jest.fn(),
    getGroupUserMembers: jest.fn(),
    getUserPhotoWithSizeLimit: jest.fn(),
    getGroupPhotoWithSizeLimit: jest.fn(),
    getOrganization: jest.fn(),
  } as any;

  afterEach(() => jest.resetAllMocks());

  async function* getExampleUsers() {
    yield {
      id: 'userid',
      displayName: 'User Name',
      mail: 'user.name@example.com',
      accountEnabled: true,
    };
  }
  async function* getExampleGroups() {
    yield {
      id: 'groupid',
      displayName: 'Group Name',
      description: 'Group Description',
      mail: 'group@example.com',
    };
  }
  async function* getExampleGroupMembers(): AsyncIterable<GroupMember> {
    yield {
      '@odata.type': '#microsoft.graph.group',
      id: 'childgroupid',
      displayName: 'Child Group Name',
      description: 'Child Group Description',
      mail: 'childgroup@example.com',
    };
    yield {
      '@odata.type': '#microsoft.graph.user',
      id: 'userid',
    };
  }

  describe('readMicrosoftGraphUsers', () => {
    it('should read users', async () => {
      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphUsers(client, {
        userFilter: 'accountEnabled eq true',
        logger: mockServices.logger.mock(),
      });

      expect(users).toEqual([
        user({
          metadata: {
            annotations: {
              'graph.microsoft.com/user-id': 'userid',
              'microsoft.com/email': 'user.name@example.com',
            },
            name: 'user.name_example.com',
          },
          spec: {
            profile: {
              displayName: 'User Name',
              email: 'user.name@example.com',
              picture: 'data:image/jpeg;base64,...',
            },
            memberOf: [],
          },
        }),
      ]);

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          filter: 'accountEnabled eq true',
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(1);
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledWith(
        'userid',
        120,
      );
    });

    it('should read users with advanced query mode', async () => {
      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphUsers(client, {
        queryMode: 'advanced',
        userFilter: 'accountEnabled eq true',
        logger: mockServices.logger.mock(),
      });

      expect(users).toEqual([
        user({
          metadata: {
            annotations: {
              'graph.microsoft.com/user-id': 'userid',
              'microsoft.com/email': 'user.name@example.com',
            },
            name: 'user.name_example.com',
          },
          spec: {
            profile: {
              displayName: 'User Name',
              email: 'user.name@example.com',
              picture: 'data:image/jpeg;base64,...',
            },
            memberOf: [],
          },
        }),
      ]);

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          filter: 'accountEnabled eq true',
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        'advanced',
        undefined,
        undefined,
      );
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(1);
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledWith(
        'userid',
        120,
      );
    });

    it('should read users with userExpand and custom transformer', async () => {
      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphUsers(client, {
        userExpand: 'manager',
        userFilter: 'accountEnabled eq true',
        transformer: async () => ({
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'User',
          metadata: { name: 'x' },
          spec: { memberOf: [] },
        }),
        logger: mockServices.logger.mock(),
      });

      expect(users).toEqual([
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'User',
          metadata: { name: 'x' },
          spec: { memberOf: [] },
        },
      ]);

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          expand: 'manager',
          filter: 'accountEnabled eq true',
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(1);
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledWith(
        'userid',
        120,
      );
    });

    it('should read users from different endpoints', async () => {
      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphUsers(client, {
        userFilter: 'accountEnabled eq true',
        userPath: '/users/x/y',
        logger: mockServices.logger.mock(),
      });

      expect(users).toEqual([
        user({
          metadata: {
            annotations: {
              'graph.microsoft.com/user-id': 'userid',
              'microsoft.com/email': 'user.name@example.com',
            },
            name: 'user.name_example.com',
          },
          spec: {
            profile: {
              displayName: 'User Name',
              email: 'user.name@example.com',
              picture: 'data:image/jpeg;base64,...',
            },
            memberOf: [],
          },
        }),
      ]);

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          filter: 'accountEnabled eq true',
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        undefined,
        '/users/x/y',
        undefined,
      );
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(1);
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledWith(
        'userid',
        120,
      );
    });

    it('should skip disabled users', async () => {
      client.getUsers.mockImplementation(async function* () {
        yield {
          id: 'enabled',
          displayName: 'Enabled',
          mail: 'enabled@example.com',
          accountEnabled: true,
        };
        yield {
          id: 'disabled',
          displayName: 'Disabled',
          mail: 'disabled@example.com',
          accountEnabled: false,
        };
        yield {
          id: 'unset',
          displayName: 'Unset',
          mail: 'unset@example.com',
        };
      });
      client.getUserPhotoWithSizeLimit.mockResolvedValue(undefined);

      const { users } = await readMicrosoftGraphUsers(client, {
        logger: mockServices.logger.mock(),
      });

      expect(users.map(u => u.metadata.name)).toEqual([
        'enabled_example.com',
        'unset_example.com',
      ]);
    });

    it('should request default fields including accountEnabled when userSelect is not configured', async () => {
      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(undefined);

      await readMicrosoftGraphUsers(client, {
        logger: mockServices.logger.mock(),
      });

      expect(client.getUsers).toHaveBeenCalledWith(
        { select: expect.arrayContaining(['accountEnabled']), top: 999 },
        undefined,
        undefined,
        undefined,
      );
    });

    it('should add accountEnabled to select when userSelect is configured', async () => {
      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(undefined);

      await readMicrosoftGraphUsers(client, {
        userSelect: ['id', 'displayName', 'mail'],
        logger: mockServices.logger.mock(),
      });

      expect(client.getUsers).toHaveBeenCalledWith(
        {
          select: ['id', 'displayName', 'mail', 'accountEnabled'],
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
    });

    it('should use default fields when userSelect is an empty array', async () => {
      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(undefined);

      await readMicrosoftGraphUsers(client, {
        userSelect: [],
        logger: mockServices.logger.mock(),
      });

      expect(client.getUsers).toHaveBeenCalledWith(
        {
          select: expect.arrayContaining([
            'displayName',
            'mail',
            'userPrincipalName',
            'accountEnabled',
          ]),
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
    });
  });

  describe('readMicrosoftGraphUsersInGroups', () => {
    it('should read users from Groups', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupUserMembers.mockImplementation(getExampleUsers);

      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphUsersInGroups(client, {
        userGroupMemberFilter: 'securityEnabled eq true',
        logger: mockServices.logger.mock(),
      });

      expect(users).toEqual([
        user({
          metadata: {
            annotations: {
              'graph.microsoft.com/user-id': 'userid',
              'microsoft.com/email': 'user.name@example.com',
            },
            name: 'user.name_example.com',
          },
          spec: {
            profile: {
              displayName: 'User Name',
              email: 'user.name@example.com',
              picture: 'data:image/jpeg;base64,...',
            },
            memberOf: [],
          },
        }),
      ]);

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq true',
          select: ['id', 'displayName'],
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );

      expect(client.getGroupUserMembers).toHaveBeenCalledTimes(1);
      expect(client.getGroupUserMembers).toHaveBeenCalledWith(
        'groupid',
        { select: expect.arrayContaining(['accountEnabled']), top: 999 },
        undefined,
        undefined,
      );

      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(1);
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledWith(
        'userid',
        120,
      );
    });

    it('should skip disabled users fetched via group membership', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupUserMembers.mockImplementation(async function* () {
        yield {
          id: 'enabled-user',
          displayName: 'Enabled User',
          mail: 'enabled@example.com',
          accountEnabled: true,
        };
        yield {
          id: 'disabled-user',
          displayName: 'Disabled User',
          mail: 'disabled@example.com',
          accountEnabled: false,
        };
        yield {
          id: 'unset-user',
          displayName: 'Unset User',
          mail: 'unset@example.com',
        };
      });
      client.getUserPhotoWithSizeLimit.mockResolvedValue(undefined);

      const { users } = await readMicrosoftGraphUsersInGroups(client, {
        userGroupMemberFilter: 'securityEnabled eq true',
        logger: mockServices.logger.mock(),
      });

      const names = users.map(u => u.metadata.name);
      expect(names).toEqual(['enabled_example.com', 'unset_example.com']);
    });

    it('should include accountEnabled in select when userSelect is set', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupUserMembers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(undefined);

      await readMicrosoftGraphUsersInGroups(client, {
        userGroupMemberFilter: 'securityEnabled eq true',
        userSelect: ['id', 'displayName', 'mail'],
        logger: mockServices.logger.mock(),
      });

      expect(client.getGroupUserMembers).toHaveBeenCalledWith(
        'groupid',
        {
          select: ['id', 'displayName', 'mail', 'accountEnabled'],
          top: 999,
        },
        undefined,
        undefined,
      );
    });

    it('should request default fields including accountEnabled when userSelect is not configured', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupUserMembers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(undefined);

      await readMicrosoftGraphUsersInGroups(client, {
        userGroupMemberFilter: 'securityEnabled eq true',
        logger: mockServices.logger.mock(),
      });

      expect(client.getGroupUserMembers).toHaveBeenCalledWith(
        'groupid',
        { select: expect.arrayContaining(['accountEnabled']), top: 999 },
        undefined,
        undefined,
      );
    });

    it('should use default fields when userSelect is an empty array', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupUserMembers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(undefined);

      await readMicrosoftGraphUsersInGroups(client, {
        userGroupMemberFilter: 'securityEnabled eq true',
        userSelect: [],
        logger: mockServices.logger.mock(),
      });

      expect(client.getGroupUserMembers).toHaveBeenCalledWith(
        'groupid',
        {
          select: expect.arrayContaining([
            'displayName',
            'mail',
            'userPrincipalName',
            'accountEnabled',
          ]),
          top: 999,
        },
        undefined,
        undefined,
      );
    });

    it('should read users from Groups with advanced query mode', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupUserMembers.mockImplementation(getExampleUsers);

      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphUsersInGroups(client, {
        queryMode: 'advanced',
        userGroupMemberFilter: 'securityEnabled eq true',
        logger: mockServices.logger.mock(),
      });

      expect(users).toEqual([
        user({
          metadata: {
            annotations: {
              'graph.microsoft.com/user-id': 'userid',
              'microsoft.com/email': 'user.name@example.com',
            },
            name: 'user.name_example.com',
          },
          spec: {
            profile: {
              displayName: 'User Name',
              email: 'user.name@example.com',
              picture: 'data:image/jpeg;base64,...',
            },
            memberOf: [],
          },
        }),
      ]);

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq true',
          select: ['id', 'displayName'],
          top: 999,
        },
        'advanced',
        undefined,
        undefined,
      );

      expect(client.getGroupUserMembers).toHaveBeenCalledTimes(1);
      expect(client.getGroupUserMembers).toHaveBeenCalledWith(
        'groupid',
        { select: expect.arrayContaining(['accountEnabled']), top: 999 },
        'advanced',
        undefined,
      );

      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(1);
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledWith(
        'userid',
        120,
      );
    });

    it('should read users with userExpand, groupExpand and custom transformer', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupUserMembers.mockImplementation(getExampleUsers);

      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphUsersInGroups(client, {
        userExpand: 'manager',
        userGroupMemberFilter: 'securityEnabled eq true',
        groupExpand: 'member',
        transformer: async () => ({
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'User',
          metadata: { name: 'x' },
          spec: { memberOf: [] },
        }),
        logger: mockServices.logger.mock(),
      });

      expect(users).toEqual([
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'User',
          metadata: { name: 'x' },
          spec: { memberOf: [] },
        },
      ]);

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          expand: 'member',
          filter: 'securityEnabled eq true',
          select: ['id', 'displayName'],
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );

      expect(client.getGroupUserMembers).toHaveBeenCalledTimes(1);
      expect(client.getGroupUserMembers).toHaveBeenCalledWith(
        'groupid',
        {
          expand: 'manager',
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        undefined,
        undefined,
      );

      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(1);
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledWith(
        'userid',
        120,
      );
    });

    it('should read users from different group endpoints', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupUserMembers.mockImplementation(getExampleUsers);

      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphUsersInGroups(client, {
        userGroupMemberFilter: 'securityEnabled eq true',
        userGroupMemberPath: '/groups/x/y',
        logger: mockServices.logger.mock(),
      });

      expect(users).toEqual([
        user({
          metadata: {
            annotations: {
              'graph.microsoft.com/user-id': 'userid',
              'microsoft.com/email': 'user.name@example.com',
            },
            name: 'user.name_example.com',
          },
          spec: {
            profile: {
              displayName: 'User Name',
              email: 'user.name@example.com',
              picture: 'data:image/jpeg;base64,...',
            },
            memberOf: [],
          },
        }),
      ]);

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq true',
          select: ['id', 'displayName'],
          top: 999,
        },
        undefined,
        '/groups/x/y',
        undefined,
      );
    });
  });

  describe('readMicrosoftGraphOrganization', () => {
    it('should read organization', async () => {
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });

      const { rootGroup } = await readMicrosoftGraphOrganization(
        client,
        'tenantid',
      );

      expect(rootGroup).toEqual(
        group({
          metadata: {
            annotations: {
              'graph.microsoft.com/tenant-id': 'tenantid',
            },
            name: 'organization_name',
            description: 'Organization Name',
          },
          spec: {
            type: 'root',
            profile: {
              displayName: 'Organization Name',
            },
            children: [],
          },
        }),
      );

      expect(client.getOrganization).toHaveBeenCalledTimes(1);
      expect(client.getOrganization).toHaveBeenCalledWith(
        'tenantid',
        undefined,
      );
    });

    it('should read organization with custom transformer', async () => {
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });

      const { rootGroup } = await readMicrosoftGraphOrganization(
        client,
        'tenantid',
        { transformer: async _ => undefined },
      );

      expect(rootGroup).toEqual(undefined);

      expect(client.getOrganization).toHaveBeenCalledTimes(1);
      expect(client.getOrganization).toHaveBeenCalledWith(
        'tenantid',
        undefined,
      );
    });
  });

  describe('readMicrosoftGraphGroups', () => {
    it('should read groups', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { groups, groupMember, groupMemberOf, rootGroup } =
        await readMicrosoftGraphGroups(client, 'tenantid', {
          groupFilter: 'securityEnabled eq false',
        });

      const expectedRootGroup = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/tenant-id': 'tenantid',
          },
          name: 'organization_name',
          description: 'Organization Name',
        },
        spec: {
          type: 'root',
          profile: {
            displayName: 'Organization Name',
          },
          children: [],
        },
      });
      expect(groups).toEqual([
        expectedRootGroup,
        group({
          metadata: {
            annotations: {
              'graph.microsoft.com/group-id': 'groupid',
            },
            name: 'group_name',
            description: 'Group Description',
          },
          spec: {
            type: 'team',
            profile: {
              displayName: 'Group Name',
              email: 'group@example.com',
              // TODO: Loading groups photos doesn't work right now as Microsoft
              // Graph doesn't allows this yet
              /* picture: 'data:image/jpeg;base64,...',*/
            },
            children: [],
          },
        }),
      ]);
      expect(rootGroup).toEqual(expectedRootGroup);
      expect(groupMember.get('groupid')).toEqual(new Set(['childgroupid']));
      expect(groupMemberOf.get('userid')).toEqual(new Set(['groupid']));
      expect(groupMember.get('organization_name')).toEqual(new Set());

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq false',
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroupMembers).toHaveBeenCalledTimes(1);
      expect(client.getGroupMembers).toHaveBeenCalledWith(
        'groupid',
        {
          top: 999,
        },
        undefined,
        undefined,
      );
      // TODO: Loading groups photos doesn't work right now as Microsoft Graph
      // doesn't allows this yet
      // expect(client.getGroupPhotoWithSizeLimit).toBeCalledTimes(1);
      // expect(client.getGroupPhotoWithSizeLimit).toBeCalledWith('groupid', 120);
    });

    it('should read groups with advanced query mode', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { groups, groupMember, groupMemberOf, rootGroup } =
        await readMicrosoftGraphGroups(client, 'tenantid', {
          queryMode: 'advanced',
          groupFilter: 'securityEnabled eq false',
        });

      const expectedRootGroup = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/tenant-id': 'tenantid',
          },
          name: 'organization_name',
          description: 'Organization Name',
        },
        spec: {
          type: 'root',
          profile: {
            displayName: 'Organization Name',
          },
          children: [],
        },
      });
      expect(groups).toEqual([
        expectedRootGroup,
        group({
          metadata: {
            annotations: {
              'graph.microsoft.com/group-id': 'groupid',
            },
            name: 'group_name',
            description: 'Group Description',
          },
          spec: {
            type: 'team',
            profile: {
              displayName: 'Group Name',
              email: 'group@example.com',
              // TODO: Loading groups photos doesn't work right now as Microsoft
              // Graph doesn't allows this yet
              /* picture: 'data:image/jpeg;base64,...',*/
            },
            children: [],
          },
        }),
      ]);
      expect(rootGroup).toEqual(expectedRootGroup);
      expect(groupMember.get('groupid')).toEqual(new Set(['childgroupid']));
      expect(groupMemberOf.get('userid')).toEqual(new Set(['groupid']));
      expect(groupMember.get('organization_name')).toEqual(new Set());

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq false',
          top: 999,
        },
        'advanced',
        undefined,
        undefined,
      );
      expect(client.getGroupMembers).toHaveBeenCalledTimes(1);
      expect(client.getGroupMembers).toHaveBeenCalledWith(
        'groupid',
        {
          top: 999,
        },
        undefined,
        undefined,
      );
      // TODO: Loading groups photos doesn't work right now as Microsoft Graph
      // doesn't allows this yet
      // expect(client.getGroupPhotoWithSizeLimit).toBeCalledTimes(1);
      // expect(client.getGroupPhotoWithSizeLimit).toBeCalledWith('groupid', 120);
    });

    it('should read groups with groupExpand', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { groups, groupMember, groupMemberOf, rootGroup } =
        await readMicrosoftGraphGroups(client, 'tenantid', {
          groupExpand: 'member',
          groupFilter: 'securityEnabled eq false',
        });

      const expectedRootGroup = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/tenant-id': 'tenantid',
          },
          name: 'organization_name',
          description: 'Organization Name',
        },
        spec: {
          type: 'root',
          profile: {
            displayName: 'Organization Name',
          },
          children: [],
        },
      });
      expect(groups).toEqual([
        expectedRootGroup,
        group({
          metadata: {
            annotations: {
              'graph.microsoft.com/group-id': 'groupid',
            },
            name: 'group_name',
            description: 'Group Description',
          },
          spec: {
            type: 'team',
            profile: {
              displayName: 'Group Name',
              email: 'group@example.com',
              // TODO: Loading groups photos doesn't work right now as Microsoft
              // Graph doesn't allows this yet
              /* picture: 'data:image/jpeg;base64,...',*/
            },
            children: [],
          },
        }),
      ]);
      expect(rootGroup).toEqual(expectedRootGroup);
      expect(groupMember.get('groupid')).toEqual(new Set(['childgroupid']));
      expect(groupMemberOf.get('userid')).toEqual(new Set(['groupid']));
      expect(groupMember.get('organization_name')).toEqual(new Set());

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          expand: 'member',
          filter: 'securityEnabled eq false',
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroupMembers).toHaveBeenCalledTimes(1);
      expect(client.getGroupMembers).toHaveBeenCalledWith(
        'groupid',
        {
          top: 999,
        },
        undefined,
        undefined,
      );
      // TODO: Loading groups photos doesn't work right now as Microsoft Graph
      // doesn't allows this yet
      // expect(client.getGroupPhotoWithSizeLimit).toBeCalledTimes(1);
      // expect(client.getGroupPhotoWithSizeLimit).toBeCalledWith('groupid', 120);
    });

    it('should read security groups', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { groups, rootGroup } = await readMicrosoftGraphGroups(
        client,
        'tenantid',
        {
          groupFilter: 'securityEnabled eq true',
        },
      );

      const expectedRootGroup = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/tenant-id': 'tenantid',
          },
          name: 'organization_name',
          description: 'Organization Name',
        },
        spec: {
          type: 'root',
          profile: {
            displayName: 'Organization Name',
          },
          children: [],
        },
      });
      expect(groups).toEqual([
        expectedRootGroup,
        group({
          metadata: {
            annotations: {
              'graph.microsoft.com/group-id': 'groupid',
            },
            name: 'group_name',
            description: 'Group Description',
          },
          spec: {
            type: 'team',
            profile: {
              displayName: 'Group Name',
              email: 'group@example.com',
            },
            children: [],
          },
        }),
      ]);
      expect(rootGroup).toEqual(expectedRootGroup);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq true',
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroupMembers).toHaveBeenCalledTimes(1);
      expect(client.getGroupMembers).toHaveBeenCalledWith(
        'groupid',
        {
          top: 999,
        },
        undefined,
        undefined,
      );
    });

    it('should read groups and their sub groups', async () => {
      async function* getExampleGroupMembersForSubGroup(): AsyncIterable<GroupMember> {
        yield {
          '@odata.type': '#microsoft.graph.user',
          id: 'userid2',
        };
      }

      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementationOnce(getExampleGroupMembers);
      client.getGroupMembers.mockImplementationOnce(
        getExampleGroupMembersForSubGroup,
      );
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { groups, groupMember, groupMemberOf, rootGroup } =
        await readMicrosoftGraphGroups(client, 'tenantid', {
          groupIncludeSubGroups: true,
        });

      const expectedRootGroup = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/tenant-id': 'tenantid',
          },
          name: 'organization_name',
          description: 'Organization Name',
        },
        spec: {
          type: 'root',
          profile: {
            displayName: 'Organization Name',
          },
          children: [],
        },
      });
      expect(groups).toEqual([
        expectedRootGroup,
        group({
          metadata: {
            annotations: {
              'graph.microsoft.com/group-id': 'childgroupid',
            },
            name: 'child_group_name',
            description: 'Child Group Description',
          },
          spec: {
            type: 'team',
            profile: {
              displayName: 'Child Group Name',
              email: 'childgroup@example.com',
              // TODO: Loading groups photos doesn't work right now as Microsoft
              // Graph doesn't allows this yet
              /* picture: 'data:image/jpeg;base64,...',*/
            },
            children: [],
          },
        }),
        group({
          metadata: {
            annotations: {
              'graph.microsoft.com/group-id': 'groupid',
            },
            name: 'group_name',
            description: 'Group Description',
          },
          spec: {
            type: 'team',
            profile: {
              displayName: 'Group Name',
              email: 'group@example.com',
              // TODO: Loading groups photos doesn't work right now as Microsoft
              // Graph doesn't allows this yet
              /* picture: 'data:image/jpeg;base64,...',*/
            },
            children: [],
          },
        }),
      ]);
      expect(rootGroup).toEqual(expectedRootGroup);
      expect(groupMember.get('groupid')).toEqual(new Set(['childgroupid']));
      expect(groupMemberOf.get('userid')).toEqual(new Set(['groupid']));
      expect(groupMemberOf.get('userid2')).toEqual(new Set(['childgroupid']));
      expect(groupMember.get('organization_name')).toEqual(new Set());

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroupMembers).toHaveBeenCalledTimes(2);
      expect(client.getGroupMembers).toHaveBeenCalledWith(
        'groupid',
        {
          top: 999,
        },
        undefined,
        undefined,
      );
      expect(client.getGroupMembers).toHaveBeenCalledWith(
        'childgroupid',
        {
          top: 999,
        },
        undefined,
        undefined,
      );
      // TODO: Loading groups photos doesn't work right now as Microsoft Graph
      // doesn't allows this yet
      // expect(client.getGroupPhotoWithSizeLimit).toBeCalledTimes(1);
      // expect(client.getGroupPhotoWithSizeLimit).toBeCalledWith('groupid', 120);
    });

    it.each([false, true])(
      'should emit one entity per Graph group across paginated memberships (reverse order: %s)',
      async reverseOrder => {
        const primaryGroups = [
          { id: 'parent-a', displayName: 'Parent A' },
          { id: 'parent-b', displayName: 'Parent B' },
          {
            id: 'main-child',
            displayName: 'Main Child',
            description: 'Authoritative description',
          },
        ];
        const child: GroupMember = {
          '@odata.type': '#microsoft.graph.group',
          id: 'main-child',
          displayName: 'Main Child',
          description: 'Membership description',
          mailNickname: 'main-alias',
          securityEnabled: false,
          mail: 'main@example.com',
        };
        const shared: GroupMember = {
          '@odata.type': '#microsoft.graph.group',
          id: 'shared-child',
          displayName: 'Shared Child',
        };
        const memberships: Record<string, GroupMember[]> = {
          'parent-a': [child, shared],
          'parent-b': [shared, child],
          'main-child': [
            { '@odata.type': '#microsoft.graph.user', id: 'main-user' },
            {
              '@odata.type': '#microsoft.graph.group',
              id: 'grandchild',
              displayName: 'Grandchild',
            },
          ],
          'shared-child': [
            { '@odata.type': '#microsoft.graph.user', id: 'shared-user' },
            {
              '@odata.type': '#microsoft.graph.group',
              id: 'deeper-child',
              displayName: 'Deeper Child',
            },
          ],
          grandchild: [
            { '@odata.type': '#microsoft.graph.user', id: 'grandchild-user' },
          ],
        };
        client.getGroups.mockImplementation(async function* () {
          const ordered = reverseOrder
            ? [...primaryGroups].reverse()
            : primaryGroups;
          yield* ordered.slice(0, 2);
          // Allow earlier groups to start processing before the next page arrives.
          await new Promise<void>(resolve => setImmediate(resolve));
          yield* ordered.slice(2);
        });
        client.getGroupMembers.mockImplementation(async function* (id) {
          if (id === 'shared-child') {
            // Let both parents discover this group while its read is in flight.
            await new Promise<void>(resolve => setImmediate(resolve));
          }
          yield* memberships[id];
        });
        client.getOrganization.mockResolvedValue({ id: 'tenantid' });

        const { groups, groupMember, groupMemberOf } =
          await readMicrosoftGraphGroups(client, 'tenantid', {
            groupIncludeSubGroups: true,
            groupSelect: ['id', 'displayName', 'description'],
            organizationTransformer: async () => undefined,
          });

        expect(groups.map(g => g.metadata.name).sort()).toEqual([
          'grandchild',
          'main_child',
          'parent_a',
          'parent_b',
          'shared_child',
        ]);
        const queriedChild = groups.find(g => g.metadata.name === 'main_child');
        expect(queriedChild?.metadata.description).toBe(
          'Authoritative description',
        );
        expect(queriedChild?.spec.profile?.email).toBeUndefined();
        expect(
          groups
            .map(g => g.metadata.annotations?.['graph.microsoft.com/group-id'])
            .sort(),
        ).toEqual([
          'grandchild',
          'main-child',
          'parent-a',
          'parent-b',
          'shared-child',
        ]);
        expect(client.getGroups.mock.calls[0][0]?.select).toEqual([
          'id',
          'displayName',
          'description',
        ]);
        expect(
          client.getGroupMembers.mock.calls.map(([id]) => id).sort(),
        ).toEqual([
          'grandchild',
          'main-child',
          'parent-a',
          'parent-b',
          'shared-child',
        ]);
        expect(groupMember.get('parent-a')).toEqual(
          new Set(['main-child', 'shared-child']),
        );
        expect(groupMember.get('parent-b')).toEqual(
          new Set(['main-child', 'shared-child']),
        );
        expect(groupMember.get('main-child')).toEqual(new Set(['grandchild']));
        expect(groupMemberOf.get('main-user')).toEqual(new Set(['main-child']));
        expect(groupMemberOf.get('shared-user')).toEqual(
          new Set(['shared-child']),
        );
        expect(groupMemberOf.get('grandchild-user')).toEqual(
          new Set(['grandchild']),
        );

        const mainUser = user({
          metadata: {
            name: 'main_user',
            annotations: { 'graph.microsoft.com/user-id': 'main-user' },
          },
        });
        resolveRelations(
          undefined,
          groups,
          [mainUser],
          groupMember,
          groupMemberOf,
        );
        expect(mainUser.spec.memberOf).toEqual(
          expect.arrayContaining(['group:default/main_child']),
        );
        expect(mainUser.spec.memberOf).not.toEqual(
          expect.arrayContaining(['group:default/main-alias']),
        );
      },
    );

    it.each([
      {
        memberNamespace: 'engineering',
        excludeQuery: false,
        expectedChildren: [
          {
            ref: 'group:engineering/child',
            description: 'Query',
            email: undefined,
          },
        ],
        expectedMembershipReads: ['child', 'parent'],
      },
      {
        memberNamespace: 'legacy',
        excludeQuery: false,
        expectedChildren: [
          {
            ref: 'group:engineering/child',
            description: 'Query',
            email: undefined,
          },
        ],
        expectedMembershipReads: ['child', 'parent'],
      },
      {
        memberNamespace: 'legacy',
        excludeQuery: true,
        expectedChildren: [],
        expectedMembershipReads: ['parent'],
      },
    ])(
      'should use one queried identity per Graph ID ($memberNamespace, query excluded: $excludeQuery)',
      async ({
        memberNamespace,
        excludeQuery,
        expectedChildren,
        expectedMembershipReads,
      }) => {
        client.getGroups.mockImplementation(async function* () {
          yield { id: 'parent', displayName: 'Parent' };
          await new Promise<void>(resolve => setImmediate(resolve));
          yield { id: 'child', displayName: 'Child', description: 'Query' };
        });
        client.getGroupMembers.mockImplementation(async function* (id) {
          if (id === 'parent') {
            yield {
              '@odata.type': '#microsoft.graph.group',
              id: 'child',
              displayName: 'Child',
              description: 'Membership',
              mail: 'child@example.com',
            };
          } else if (id === 'child') {
            yield { '@odata.type': '#microsoft.graph.user', id: 'child-user' };
          }
        });
        client.getOrganization.mockResolvedValue({ id: 'tenantid' });

        const { groups } = await readMicrosoftGraphGroups(client, 'tenantid', {
          groupIncludeSubGroups: true,
          groupSelect: ['id', 'displayName', 'description'],
          organizationTransformer: async () => undefined,
          groupTransformer: async entry => {
            if (entry.description === 'Membership') {
              // A late membership transform must not override the queried group.
              await new Promise<void>(resolve => setImmediate(resolve));
            }
            if (excludeQuery && entry.description === 'Query') {
              return undefined;
            }
            const entity = await defaultGroupTransformer(entry);
            if (entity && entry.id === 'child') {
              entity.metadata.namespace =
                entry.description === 'Query' ? 'engineering' : memberNamespace;
            }
            return entity;
          },
        });

        const summaries = groups.map(entity => ({
          ref: stringifyEntityRef(entity),
          description: entity.metadata.description,
          email: entity.spec.profile?.email,
        }));
        expect(summaries.sort((a, b) => a.ref.localeCompare(b.ref))).toEqual([
          {
            ref: 'group:default/parent',
            description: undefined,
            email: undefined,
          },
          ...expectedChildren,
        ]);
        expect(
          client.getGroupMembers.mock.calls.map(([id]) => id).sort(),
        ).toEqual(expectedMembershipReads);
        expect(client.getGroups.mock.calls[0][0]?.select).toEqual([
          'id',
          'displayName',
          'description',
        ]);
      },
    );

    it('should read groups from different endpoints paths', async () => {
      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { groups, groupMember, groupMemberOf, rootGroup } =
        await readMicrosoftGraphGroups(client, 'tenantid', {
          groupFilter: 'securityEnabled eq false',
          groupPath: '/groups/x/y',
        });

      const expectedRootGroup = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/tenant-id': 'tenantid',
          },
          name: 'organization_name',
          description: 'Organization Name',
        },
        spec: {
          type: 'root',
          profile: {
            displayName: 'Organization Name',
          },
          children: [],
        },
      });
      expect(groups).toEqual([
        expectedRootGroup,
        group({
          metadata: {
            annotations: {
              'graph.microsoft.com/group-id': 'groupid',
            },
            name: 'group_name',
            description: 'Group Description',
          },
          spec: {
            type: 'team',
            profile: {
              displayName: 'Group Name',
              email: 'group@example.com',
            },
            children: [],
          },
        }),
      ]);
      expect(rootGroup).toEqual(expectedRootGroup);
      expect(groupMember.get('groupid')).toEqual(new Set(['childgroupid']));
      expect(groupMemberOf.get('userid')).toEqual(new Set(['groupid']));
      expect(groupMember.get('organization_name')).toEqual(new Set());

      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq false',
          top: 999,
        },
        undefined,
        '/groups/x/y',
        undefined,
      );
      expect(client.getGroupMembers).toHaveBeenCalledTimes(1);
      expect(client.getGroupMembers).toHaveBeenCalledWith(
        'groupid',
        {
          top: 999,
        },
        undefined,
        undefined,
      );
    });
  });

  describe('resolveRelations', () => {
    it('should resolve relations', async () => {
      const rootGroup = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/tenant-id': 'tenant-id-root',
          },
          name: 'root',
        },
        spec: {
          type: 'root',
          children: [],
        },
      });
      const groupA = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/group-id': 'group-id-a',
          },
          name: 'a',
        },
      });
      const groupB = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/group-id': 'group-id-b',
          },
          name: 'b',
        },
      });
      const groupC = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/group-id': 'group-id-c',
          },
          name: 'c',
        },
      });
      const groupD = group({
        metadata: {
          annotations: {
            'graph.microsoft.com/group-id': 'group-id-d',
          },
          name: 'd',
        },
      });
      const user1 = user({
        metadata: {
          annotations: {
            'graph.microsoft.com/user-id': 'user-id-1',
          },
          name: 'user1',
        },
      });
      const user2 = user({
        metadata: {
          annotations: {
            'graph.microsoft.com/user-id': 'user-id-2',
          },
          name: 'user2',
        },
      });
      const groups = [rootGroup, groupA, groupB, groupC, groupD];
      const users = [user1, user2];
      const groupMember = new Map<string, Set<string>>();
      groupMember.set('group-id-b', new Set(['group-id-c']));
      groupMember.set('group-id-d', new Set(['group-id-c']));
      const groupMemberOf = new Map<string, Set<string>>();
      groupMemberOf.set('user-id-1', new Set(['group-id-a']));
      groupMemberOf.set('user-id-2', new Set(['group-id-c']));

      // We have a root groups
      // We have three groups: a, b, c. c is child of b and d, b should be picked as it's first
      // we have two users: u1, u2. u1 is member of a, u2 is member of c
      resolveRelations(rootGroup, groups, users, groupMember, groupMemberOf);

      expect(rootGroup.spec.parent).toBeUndefined();
      expect(rootGroup.spec.children).toEqual(
        expect.arrayContaining(['group:default/a', 'group:default/b']),
      );

      expect(groupA.spec.parent).toEqual('group:default/root');
      expect(groupA.spec.children).toEqual(expect.arrayContaining([]));

      expect(groupB.spec.parent).toEqual('group:default/root');
      expect(groupB.spec.children).toEqual(
        expect.arrayContaining(['group:default/c']),
      );

      expect(groupC.spec.parent).toEqual('group:default/b');
      expect(groupC.spec.children).toEqual(expect.arrayContaining([]));

      expect(groupD.spec.parent).toEqual('group:default/root');
      expect(groupD.spec.children).toEqual(
        expect.arrayContaining(['group:default/c']),
      );

      expect(user1.spec.memberOf).toEqual(
        expect.arrayContaining(['group:default/a']),
      );
      expect(user2.spec.memberOf).toEqual(
        expect.arrayContaining(['group:default/c']),
      );
    });
  });

  describe('readMicrosoftGraphOrg', () => {
    async function* getExampleUsersEmail() {
      yield {
        mail: 'user.name@example.com',
        accountEnabled: true,
      };
    }

    function getExampleOrg() {
      return {
        id: 'tenantid',
        displayName: 'Organization Name',
      };
    }

    it('should read all users if no filter provided', async () => {
      client.getOrganization.mockResolvedValue(getExampleOrg());

      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      await readMicrosoftGraphOrg(client, 'tenantid', {
        logger: mockServices.logger.mock(),
        groupFilter: 'securityEnabled eq false',
      });

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          filter: undefined,
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq false',
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
    });

    it('should read users using userExpand and userFilter', async () => {
      client.getOrganization.mockResolvedValue(getExampleOrg());

      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      await readMicrosoftGraphOrg(client, 'tenantid', {
        logger: mockServices.logger.mock(),
        userExpand: 'manager',
        userFilter: 'accountEnabled eq true',
        groupFilter: 'securityEnabled eq false',
      });

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          expand: 'manager',
          filter: 'accountEnabled eq true',
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          filter: 'securityEnabled eq false',
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
    });

    it('should ignore loading photos if loadPhotos is false', async () => {
      client.getOrganization.mockResolvedValue(getExampleOrg());

      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      await readMicrosoftGraphOrg(client, 'tenantid', {
        logger: mockServices.logger.mock(),
        loadUserPhotos: false,
      });

      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(0);

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
    });

    it('should read users with userSelect', async () => {
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });

      client.getUsers.mockImplementation(getExampleUsersEmail);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);

      await readMicrosoftGraphOrg(client, 'tenantid', {
        logger: mockServices.logger.mock(),
        userSelect: ['mail'],
      });

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          select: ['mail', 'id', 'accountEnabled'],
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
    });

    it('should read users using userExpand and userGroupMemberFilter', async () => {
      client.getOrganization.mockResolvedValue({
        id: 'tenantid',
        displayName: 'Organization Name',
      });

      client.getUsers.mockImplementation(getExampleUsers);
      client.getUserPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getGroupUserMembers.mockImplementation(getExampleUsers);
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      await readMicrosoftGraphOrg(client, 'tenantid', {
        logger: mockServices.logger.mock(),
        userGroupMemberFilter: 'name eq backstage-group',
        groupFilter: 'securityEnabled eq false',
      });

      expect(client.getUsers).toHaveBeenCalledTimes(0);
      expect(client.getGroups).toHaveBeenCalledTimes(2);
      expect(client.getGroups).toHaveBeenNthCalledWith(
        1,
        {
          filter: 'name eq backstage-group',
          select: ['id', 'displayName'],
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroups).toHaveBeenNthCalledWith(
        2,
        {
          filter: 'securityEnabled eq false',
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getUserPhotoWithSizeLimit).toHaveBeenCalledTimes(1);
    });

    it('should handle loading huge amounts of users', async () => {
      client.getOrganization.mockResolvedValue(getExampleOrg());

      const userCount = 200_000;

      async function* getHugeAmountsOfExampleUsers() {
        for (let i = 0; i < userCount; ++i) {
          yield {
            id: `userid-${i}`,
            displayName: 'User Name',
            mail: 'user.name@example.com',
            accountEnabled: true,
          };
        }
      }

      client.getUsers.mockImplementation(getHugeAmountsOfExampleUsers);

      client.getGroups.mockImplementation(getExampleGroups);
      client.getGroupMembers.mockImplementation(getExampleGroupMembers);
      client.getGroupPhotoWithSizeLimit.mockResolvedValue(
        'data:image/jpeg;base64,...',
      );

      const { users } = await readMicrosoftGraphOrg(client, 'tenantid', {
        logger: mockServices.logger.mock(),
        loadUserPhotos: false,
      });

      expect(users.length).toBe(userCount);

      expect(client.getUsers).toHaveBeenCalledTimes(1);
      expect(client.getUsers).toHaveBeenCalledWith(
        {
          select: expect.arrayContaining(['accountEnabled']),
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
      expect(client.getGroups).toHaveBeenCalledTimes(1);
      expect(client.getGroups).toHaveBeenCalledWith(
        {
          top: 999,
        },
        undefined,
        undefined,
        undefined,
      );
    });
  });
});
