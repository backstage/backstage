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
import {
  BackstageCredentials,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { NotAllowedError } from '@backstage/errors';
import {
  AuthorizeResult,
  BasicPermission,
  PermissionCriteria,
  PolicyDecision,
  ResourcePermission,
} from '@backstage/plugin-permission-common';
import { ConditionTransformer } from '@backstage/plugin-permission-node';
import {
  SerializedTask,
  TaskSuspension,
} from '@backstage/plugin-scaffolder-node';
import { TaskFilters } from '@backstage/plugin-scaffolder-node';

export type checkPermissionOptions = {
  credentials: BackstageCredentials;
  permissions: BasicPermission[];
  permissionService?: PermissionsService;
};

export type checkTaskPermissionOptions = {
  credentials: BackstageCredentials;
  permissions: ResourcePermission[];
  permissionService?: PermissionsService;
  task: SerializedTask & { suspension?: TaskSuspension };
  isTaskAuthorized: (
    decision: PolicyDecision,
    resource: (SerializedTask & { suspension?: TaskSuspension }) | undefined,
  ) => boolean;
};

export type authorizeConditionsOptions = {
  credentials: BackstageCredentials;
  permission: ResourcePermission;
  permissionService?: PermissionsService;
  transformConditions: ConditionTransformer<TaskFilters>;
};

/**
 * Does a basic check on permissions. Throws 403 error if any permission responds with AuthorizeResult.DENY
 */
export async function checkPermission(options: checkPermissionOptions) {
  const { permissions, permissionService, credentials } = options;
  if (permissionService) {
    const permissionRequest = permissions.map(permission => ({
      permission,
    }));
    const authorizationResponses = await permissionService.authorize(
      permissionRequest,
      { credentials: credentials },
    );

    for (const response of authorizationResponses) {
      if (response.result === AuthorizeResult.DENY) {
        throw new NotAllowedError();
      }
    }
  }
}

/**
 * Does a conditional permission check for scaffolder task reading and cancellation.
 * Throws 403 error if permission responds with AuthorizeResult.DENY, or does not resolve to true during the conditional rule check
 */
export async function checkTaskPermission(options: checkTaskPermissionOptions) {
  const {
    permissions,
    permissionService,
    credentials,
    task,
    isTaskAuthorized,
  } = options;
  if (permissionService) {
    const permissionRequest = permissions.map(permission => ({
      permission,
    }));
    const authorizationResponses = await permissionService.authorizeConditional(
      permissionRequest,
      { credentials },
    );
    for (const response of authorizationResponses) {
      if (
        response.result === AuthorizeResult.DENY ||
        !isTaskAuthorized(response, task)
      ) {
        throw new NotAllowedError();
      }
    }
  }
}

/** Fetches and transforms authorization conditions into filters, throws for denied decisions, or returns `undefined` if allowed.
 */
export const getAuthorizeConditions = async (
  options: authorizeConditionsOptions,
): Promise<PermissionCriteria<TaskFilters> | undefined> => {
  const { permission, permissionService, credentials, transformConditions } =
    options;
  if (permissionService) {
    const [taskDecision] = await permissionService.authorizeConditional(
      [{ permission: permission }],
      { credentials },
    );
    if (taskDecision.result === AuthorizeResult.DENY) {
      throw new NotAllowedError();
    }
    if (taskDecision.result === AuthorizeResult.CONDITIONAL) {
      return transformConditions(taskDecision.conditions);
    }
  }
  return undefined;
};

/**
 * Returns conditional policy decisions for a task without collapsing ALLOW
 * and CONDITIONAL into a boolean. Resume authorization needs that
 * distinction because only conditional decisions are narrowed by trigger
 * principals.
 */
export async function getTaskPermissionDecisions(options: {
  credentials: BackstageCredentials;
  permissions: ResourcePermission[];
  permissionService?: PermissionsService;
}): Promise<PolicyDecision[]> {
  if (!options.permissionService) {
    return options.permissions.map(() => ({ result: AuthorizeResult.ALLOW }));
  }
  return options.permissionService.authorizeConditional(
    options.permissions.map(permission => ({ permission })),
    { credentials: options.credentials },
  );
}
