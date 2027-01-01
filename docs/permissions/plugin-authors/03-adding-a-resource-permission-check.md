---
id: 03-adding-a-resource-permission-check
title: 3. Adding a resource permission check
description: Explains how to add a resource permission check to a Backstage plugin
---

When performing updates (or other operations) on specific [resources](../../references/glossary.md#resource-permission-plugin), the [permissions](../../references/glossary.md#permission-permission-plugin) framework allows for the [decision](../../references/glossary.md#policy-decision-permission-plugin) to be based on characteristics of the resource itself. This means that it's possible to write [policies](../../references/glossary.md#policy-permission-plugin) that (for example) allow the operation for users that own a resource, and deny the operation otherwise.

## Creating the update permission

Let's add a new permission to the file `plugins/todo-list-common/src/permissions.ts` from [the previous section](./02-adding-a-basic-permission-check.md).

```ts title="plugins/todo-list-common/src/permissions.ts"
import { createPermission } from '@backstage/plugin-permission-common';

/* highlight-add-next-line */
export const TODO_LIST_RESOURCE_TYPE = 'todo-item';

export const todoListCreatePermission = createPermission({
  name: 'todo.list.create',
  attributes: { action: 'create' },
});

/* highlight-add-start */
export const todoListUpdatePermission = createPermission({
  name: 'todo.list.update',
  attributes: { action: 'update' },
  resourceType: TODO_LIST_RESOURCE_TYPE,
});
/* highlight-add-end */

/* highlight-remove-next-line */
export const todoListPermissions = [todoListCreatePermission];
/* highlight-add-start */
export const todoListPermissions = [
  todoListCreatePermission,
  todoListUpdatePermission,
];
/* highlight-add-end */
```

Notice that unlike `todoListCreatePermission`, the `todoListUpdatePermission` permission contains a `resourceType` field. This field indicates to the permission framework that this permission is intended to be authorized in the context of a resource with type `'todo-item'`. You can use whatever string you like as the resource type, as long as you use the same value consistently for each type of resource.

## Setting up authorization for the update permission

To start, let's edit `plugins/todo-list-backend/src/plugin.ts` to add the new permission to our [plugin](../../references/glossary.md#plugin):

```ts title="plugins/todo-list-backend/src/plugin.ts"
/* highlight-remove-next-line */
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';
/* highlight-add-start */
import {
  todoListCreatePermission,
  todoListUpdatePermission,
} from '@internal/plugin-todo-list-common';
/* highlight-add-end */

// ...

/* highlight-remove-next-line */
permissionsRegistry.addPermissions([todoListCreatePermission]);
/* highlight-add-start */
permissionsRegistry.addPermissions([
  todoListCreatePermission,
  todoListUpdatePermission,
]);
/* highlight-add-end */

// ...
```

Then let's edit `plugins/todo-list-backend/src/service/router.ts` in the same manner as we did in the previous section:

```ts title="plugins/todo-list-backend/src/service/router.ts"
/* highlight-remove-next-line */
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';
/* highlight-add-start */
import {
  todoListCreatePermission,
  todoListUpdatePermission,
} from '@internal/plugin-todo-list-common';
/* highlight-add-end */

router.put('/todos', async (req, res) => {
  /* highlight-add-start */
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  /* highlight-add-end */

  if (!isTodoUpdateRequest(req.body)) {
    throw new InputError('Invalid payload');
  }
  /* highlight-add-start */
  const decision = (
    await permissions.authorize(
      [{ permission: todoListUpdatePermission, resourceRef: req.body.id }],
      { credentials },
    )
  )[0];

  if (decision.result !== AuthorizeResult.ALLOW) {
    throw new NotAllowedError('Unauthorized');
  }
  /* highlight-add-end */

  res.json(update(req.body));
});
```

**Important:** Notice that we are passing an extra `resourceRef` field, with the `id` of the todo item as the value.

This enables decisions based on characteristics of the resource, but it's important to note that policy authors will not have access to the resource ref inside of their permission policies. Instead, the policies will return [conditional decisions](../../references/glossary.md#conditional-decision-permission-plugin), which we need to now support in our plugin.

## Adding support for conditional decisions

Install the missing module:

```bash
$ yarn workspace @internal/plugin-todo-list-backend add zod@4
```

Create a new `plugins/todo-list-backend/src/service/rules.ts` file and append the following code:

```typescript title="plugins/todo-list-backend/src/service/rules.ts"
import {
  createPermissionResourceRef,
  createPermissionRule,
} from '@backstage/plugin-permission-node';
import { TODO_LIST_RESOURCE_TYPE } from '@internal/plugin-todo-list-common';
import * as z from 'zod';
import { Todo, TodoFilter } from './todos';

export const todoListPermissionResourceRef = createPermissionResourceRef<
  Todo,
  TodoFilter
>().with({
  pluginId: 'todolist',
  resourceType: TODO_LIST_RESOURCE_TYPE,
});

export const isOwner = createPermissionRule({
  name: 'IS_OWNER',
  description: 'Should allow only if the todo belongs to the user',
  resourceRef: todoListPermissionResourceRef,
  paramsSchema: z.object({
    userId: z.string().describe('User ID to match on the resource'),
  }),
  apply: (resource: Todo, { userId }) => {
    return resource.author === userId;
  },
  toQuery: ({ userId }) => {
    return {
      property: 'author',
      values: [userId],
    };
  },
});

export const rules = { isOwner };
```

The `todoListPermissionResourceRef` is a utility that encapsulates the types and constants related to the resource type. It ensures that the resource and query types are consistent across all [rules](../../references/glossary.md#rule-permission-plugin) created for this resource.

:::note

To support custom rules defined by Backstage integrators, you must export `todoListPermissionResourceRef` from the backend package, or a `*-node` package if you want to enable the creation of third-party modules.

:::

We have created a new `isOwner` rule, which is going to be automatically used by the permission framework whenever a conditional response is returned in response to an authorized request with an attached `resourceRef`.
Specifically, the `apply` function is used to understand whether the passed resource should be authorized or not.

Let's skip the `toQuery` function for now, we'll come back to that in the next section.

Now, let's add the new resource type to the permissions system via the
`PermissionsRegistryService`. You'll need to supply:

- `getResources`: a function that accepts an array of `resourceRefs` in the same format you expect to be passed to `authorize`, and returns an array of the corresponding resources.
- `resourceType`: the same value used in the permission rule above.
- `permissions`: the list of permissions that your plugin accepts.
- `rules`: an array of all the permission rules you want to support in conditional decisions.

```ts title="plugins/todo-list-backend/src/plugin.ts"
// ...
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './service/router';
import {
  todoListCreatePermission,
  todoListUpdatePermission,
} from '@internal/plugin-todo-list-common';
/* highlight-add-start */
import { getTodo } from './todos';
import { todoListPermissionResourceRef, rules } from './rules';
/* highlight-add-end */

// ...

/* highlight-remove-start */
permissionsRegistry.addPermissions([
  todoListCreatePermission,
  todoListUpdatePermission,
]);
/* highlight-remove-end */
/* highlight-add-start */
permissionsRegistry.addResourceType({
  resourceRef: todoListPermissionResourceRef,
  permissions: [todoListCreatePermission, todoListUpdatePermission],
  rules: Object.values(rules),
  getResources: async resourceRefs => {
    return Promise.all(resourceRefs.map(getTodo));
  },
});
/* highlight-add-end */
```

## Provide utilities for policy authors

Now that we have a new resource type and a corresponding rule, we need to export some utilities for policy authors to reference them.

Create a new `plugins/todo-list-backend/src/conditionExports.ts` file and add the following code:

```typescript title="plugins/todo-list-backend/src/conditionExports.ts"
import { TODO_LIST_RESOURCE_TYPE } from '@internal/plugin-todo-list-common';
import { createConditionExports } from '@backstage/plugin-permission-node';
import { todoListPermissionResourceRef, rules } from './service/rules';

const { conditions, createConditionalDecision } = createConditionExports({
  resourceRef: todoListPermissionResourceRef,
  rules,
});

export const todoListConditions = conditions;

export const createTodoListConditionalDecision = createConditionalDecision;
```

Make sure `todoListConditions` and `createTodoListConditionalDecision` are exported from the `todo-list-backend` package by editing `plugins/todo-list-backend/src/index.ts`:

```ts title="plugins/todo-list-backend/src/index.ts"
export * from './service/router';
/* highlight-add-next-line */
export * from './conditionExports';
export { exampleTodoListPlugin } from './plugin';
```

## Test the authorized update endpoint

Let's go back to the permission policy's handle function and try to authorize our new permission with an `isOwner` [condition](../../references/glossary.md#condition-permission-plugin). Update the `CustomPolicy` class in the permission policy module created during the [Getting Started](../getting-started.md) steps:

```ts
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import {
  AuthorizeResult,
  PolicyDecision,
  isPermission,
} from '@backstage/plugin-permission-common';
import { UserInfoService } from '@backstage/backend-plugin-api';
/* highlight-remove-next-line */
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';
/* highlight-add-start */
import {
  todoListCreatePermission,
  todoListUpdatePermission,
} from '@internal/plugin-todo-list-common';
import {
  todoListConditions,
  createTodoListConditionalDecision,
} from '@internal/plugin-todo-list-backend';
/* highlight-add-end */

export class CustomPolicy implements PermissionPolicy {
  constructor(private readonly userInfo: UserInfoService) {}

  async handle(
    request: PolicyQuery,
    /* highlight-remove-next-line */
    _user?: PolicyQueryUser,
    /* highlight-add-next-line */
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, todoListCreatePermission)) {
      return {
        result: AuthorizeResult.ALLOW,
      };
    }
    /* highlight-add-start */
    if (isPermission(request.permission, todoListUpdatePermission)) {
      const userEntityRef = user
        ? (await this.userInfo.getUserInfo(user.credentials)).userEntityRef
        : '';
      return createTodoListConditionalDecision(
        request.permission,
        todoListConditions.isOwner({
          userId: userEntityRef,
        }),
      );
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

For any incoming update requests, we now return a _Conditional Decision_. We are saying:

> Hey permission framework, I can't make a decision alone. Please go to the plugin with id `todolist` and ask it to apply these conditions.

To check that everything works as expected, you should now see an error in the UI whenever you try to edit an item that wasn’t created by you. Success!
