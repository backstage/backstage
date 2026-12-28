---
id: authorizing-scaffolder-template-details
title: 'Authorizing scaffolder tasks, parameters, steps, and actions'
description: How to authorize parts of a template and authorize scaffolder task access
---

The scaffolder plugin integrates with the Backstage [permission framework](../../permissions/overview.md), which allows you to control access to certain parameters and steps in your templates based on the user executing the template. It also allows you to control access to scaffolder tasks.

:::tip

To better understand the following examples make sure to review the [Writing a permission policy](../../permissions/writing-a-policy.md)) documentation before moving forward.

:::

## Authorizing template execution

The `templateExecutePermission` permission (`scaffolder.template.execute`)
controls whether a caller can execute a catalog Software Template. It uses the
`catalog-entity` resource type, so permission policies can reuse existing
catalog rules such as `hasAnnotation`, `hasLabel`, and `isEntityOwner`.

It is checked when starting a task via `POST /v2/tasks` (which also covers
`ScaffolderService.scaffold` and the `execute-template` backend action) and
when retrying a task backed by a catalog template via
`POST /v2/tasks/:taskId/retry`. Users still need `taskCreatePermission` and
catalog read access to the template entity. Reading a template's parameter
schema does not require `templateExecutePermission`, so callers can still
inspect templates they cannot execute. Inline dry runs via `POST /v2/dry-run`
have no catalog entity and continue to use `templateDryRunPermission`.

:::note

Permission policies that deny unknown permissions must explicitly allow
`scaffolder.template.execute` to retain existing template execution access.

:::

For example, the following policy allows executing only templates that carry a
specific annotation:

```ts title="packages/backend/src/plugins/permission.ts"
import { templateExecutePermission } from '@backstage/plugin-scaffolder-common/alpha';
import {
  catalogConditions,
  createCatalogConditionalDecision,
} from '@backstage/plugin-catalog-backend/alpha';
import {
  AuthorizeResult,
  isPermission,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
} from '@backstage/plugin-permission-node';

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(request: PolicyQuery): Promise<PolicyDecision> {
    if (isPermission(request.permission, templateExecutePermission)) {
      return createCatalogConditionalDecision(
        request.permission,
        catalogConditions.hasAnnotation({
          annotation: 'example.com/automation-enabled',
          value: 'true',
        }),
      );
    }

    return { result: AuthorizeResult.ALLOW };
  }
}
```

## Authorizing inline template dry runs

The `templateDryRunPermission` permission controls who can submit inline
Software Template dry runs. It applies to both the `/v2/dry-run` endpoint and
the `scaffolder:dry-run-template` backend action.

Use this permission when only selected users or services should be able to
submit inline templates. Direct dry-run requests also require
`taskCreatePermission`, and the backend action calls the same endpoint with the
caller's credentials. The `actionExecutePermission` permission still
authorizes each action that a dry run executes.

For example, the following policy allows only the user `alice` to submit
inline template dry runs:

```ts title="packages/backend/src/plugins/permission.ts"
import { templateDryRunPermission } from '@backstage/plugin-scaffolder-common/alpha';
import {
  AuthorizeResult,
  isPermission,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, templateDryRunPermission)) {
      return {
        result:
          user?.info.userEntityRef === 'user:default/alice'
            ? AuthorizeResult.ALLOW
            : AuthorizeResult.DENY,
      };
    }

    return { result: AuthorizeResult.ALLOW };
  }
}
```

## Authorizing parameters and steps

To mark specific parameters or steps as requiring permission, add the `backstage:permissions` property to the parameter or step with one or more tags. For example:

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: my_custom_template
spec:
  type: service
  parameters:
    - title: Provide some simple information
      properties:
        title:
          title: Title
          type: string
    - title: Extra information
      properties:
        description:
          title: Description
          type: string
      backstage:permissions:
        tags:
          - secret
  steps:
    - id: step1
      name: First log
      action: debug:log
      input:
        message: hello
    - id: step2
      name: Log message
      action: debug:log
      input:
        message: hello
      backstage:permissions:
        tags:
          - secret
```

In this example, the `description` parameter and the `step2` step are marked with the `secret` tag.

To conditionally authorize parameters and steps based on the user executing the template, [edit your permission policy](../../permissions/writing-a-policy.md), by targeting `templateParameterReadPermission` and `templateStepReadPermission` permissions, which are provided by the scaffolder plugin. For example:

```ts title="packages/backend/src/plugins/permission.ts"
/* highlight-add-start */
import {
  templateParameterReadPermission,
  templateStepReadPermission,
} from '@backstage/plugin-scaffolder-common/alpha';
import {
  createScaffolderActionConditionalDecision,
  scaffolderTemplateConditions,
} from '@backstage/plugin-scaffolder-backend/alpha';
/* highlight-add-end */

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (
      isPermission(request.permission, templateParameterReadPermission) ||
      isPermission(request.permission, templateStepReadPermission)
    ) {
      if (user?.info.userEntityRef === 'user:default/bob')
        return createScaffolderTemplateConditionalDecision(request.permission, {
          not: scaffolderTemplateConditions.hasTag({ tag: 'secret' }),
        });
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

In this example, the user `bob` is not authorized to read parameters or steps marked with the `secret` tag.

By combining this feature with restricting the ingestion of templates in the Catalog as recommended in our threat model, you can create a solid system to restrict certain actions.

### Authorizing actions

Similar to parameters and steps, the scaffolder plugin exposes permissions to restrict access to certain actions. This can be useful if you want to secure your templates.

To restrict access to a particular action, you can modify your permission policy as follows:

```ts title="packages/backend/src/plugins/permission.ts"
/* highlight-add-start */
import { actionExecutePermission } from '@backstage/plugin-scaffolder-common/alpha';
import {
  createScaffolderActionConditionalDecision,
  scaffolderActionConditions,
} from '@backstage/plugin-scaffolder-backend/alpha';
/* highlight-add-end */

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (isPermission(request.permission, actionExecutePermission)) {
      if (user?.info.userEntityRef === 'user:default/alice') {
        return createScaffolderActionConditionalDecision(request.permission, {
          not: scaffolderActionConditions.hasActionId({
            actionId: 'debug:log',
          }),
        });
      }
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

With this permission policy, the user `alice` won't be able to execute the `debug:log` action.

You can also restrict the input provided to the action by combining multiple rules.
In the example below, `alice` won't be able to execute `debug:log` when passing `{ "message": "not-this!" }` as action input:

```ts title="packages/backend/src/plugins/permission.ts"
/* highlight-add-start */
import { actionExecutePermission } from '@backstage/plugin-scaffolder-common/alpha';
import {
  createScaffolderActionConditionalDecision,
  scaffolderActionConditions,
} from '@backstage/plugin-scaffolder-backend/alpha';
/* highlight-add-end */

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (isPermission(request.permission, actionExecutePermission)) {
      if (user?.info.userEntityRef === 'user:default/alice') {
        return createScaffolderActionConditionalDecision(request.permission, {
          not: {
            allOf: [
              scaffolderActionConditions.hasActionId({ actionId: 'debug:log' }),
              scaffolderActionConditions.hasProperty({
                key: 'message',
                value: 'not-this!',
              }),
            ],
          },
        });
      }
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

### Authorizing scaffolder tasks

The scaffolder plugin also exposes permissions that can restrict access to tasks, task logs, task creation, and task cancellation. This can be useful if you want to control who has access to these areas of the scaffolder. You can configure policies to restrict access to tasks to only their creators, while also granting specific users the permission to view all tasks.

Backend modules can add custom rules for the `scaffolder-task` resource through
`coreServices.permissionsRegistry.addPermissionRules`. These rules are evaluated
for individual task access and task list filtering. Registering a rule does not
grant access - the permission policy must return a condition using that rule.
Read and cancellation permissions remain separate.

The following is a simple example of how to do this:

```ts title="packages/src/backend/plugins/permissions.ts"
/* highlight-add-start */
import {
  taskCancelPermission,
  taskCreatePermission,
  taskReadPermission,
} from '@backstage/plugin-scaffolder-common/alpha';
import {
  AuthorizeResult,
  isPermission,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import {
  createScaffolderTaskConditionalDecision,
  scaffolderTaskConditions,
} from '@backstage/plugin-scaffolder-backend/alpha';
/* highlight-add-end */

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (isPermission(request.permission, taskReadPermission)) {
      // Allow alice to read any task
      if (user?.info.userEntityRef === 'user:default/alice') {
        return {
          result: AuthorizeResult.ALLOW,
        };
      }

      // Allow users to read tasks they created
      return createScaffolderTaskConditionalDecision(
        request.permission,
        scaffolderTaskConditions.isTaskOwner({
          createdBy: user?.info.userEntityRef ? [user?.info.userEntityRef] : [],
        }),
      );
    }

    if (isPermission(request.permission, taskCreatePermission)) {
      const userArray = ['user:default/bob', 'user:default/alice'];
      const allowed = userArray.some(
        allowedUser => user?.info.userEntityRef === allowedUser,
      );
      if (allowed) {
        return {
          result: AuthorizeResult.ALLOW,
        };
      }
      return {
        result: AuthorizeResult.DENY,
      };
    }
    if (isPermission(request.permission, taskCancelPermission)) {
      // Allow bob to cancel only his tasks
      if (user?.info.userEntityRef === 'user:default/bob') {
        return createScaffolderTaskConditionalDecision(
          request.permission,
          scaffolderTaskConditions.isTaskOwner({
            createdBy: user?.info.userEntityRef
              ? [user?.info.userEntityRef]
              : [],
          }),
        );
      }
      // Allow alice to cancel any task
      if (user?.info.userEntityRef === 'user:default/alice') {
        return {
          result: AuthorizeResult.ALLOW,
        };
      }
      return {
        result: AuthorizeResult.DENY,
      };
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.DENY,
    };
  }
}
```

In the provided example permission policy, we only grant the user `bob` permissions to perform/access the following actions/resources:

- Read scaffolder tasks and their associated events/logs for tasks created by `bob`.
- Cancel ongoing scaffolder tasks created by `bob`.
- Trigger software templates, which effectively creates new scaffolder tasks.

On the other hand, the user `alice` is granted:

- Read access to all scaffolder tasks and their associated events/logs.
- The ability to cancel any ongoing scaffolder task.
- The ability to trigger software templates.

All other users are granted permissions to perform/access the following actions/resources:

- Read scaffolder tasks and their associated events/logs for tasks created by the user.

Although the rules exported by the scaffolder are simple, combining them can help you achieve more complex use cases.
