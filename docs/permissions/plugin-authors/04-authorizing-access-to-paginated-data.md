---
id: 04-authorizing-access-to-paginated-data
title: 4. Authorizing access to paginated data
description: Explains how to authorize access to paginated data in a Backstage plugin
---

Authorizing `GET /todos` is similar to the update endpoint, in that it should be possible to authorize access based on the characteristics of each [resource](../../references/glossary.md#resource-permission-plugin). However, we'll need to authorize a list of resources for this endpoint.

One possible solution may leverage the batching functionality to authorize all of the todos, and then returning only the ones for which the [decision](../../references/glossary.md#policy-decision-permission-plugin) was `ALLOW`:

```ts
router.get('/todos', async (req, res) => {
  /* highlight-add-next-line */
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });

  /* highlight-remove-next-line */
  res.json(getAll());
  /* highlight-add-start */
  const items = getAll();
  const decisions = await permissions.authorize(
    items.map(({ id }) => ({
      permission: todoListReadPermission,
      resourceRef: id,
    })),
    { credentials },
  );

  const filteredItems = decisions.filter(
    decision => decision.result === AuthorizeResult.ALLOW,
  );
  res.json(filteredItems);
  /* highlight-add-end */
});
```

This approach will work for simple cases, but it has a downside: it forces us to retrieve all the elements upfront and authorize them one by one. This forces the [plugin](../../references/glossary.md#plugin) implementation to handle concerns like pagination, which is currently handled by the data source.

To avoid this situation, the [permissions](../../references/glossary.md#permission-permission-plugin) framework has support for filtering items in the data source itself. In this part of the tutorial, we'll describe the steps required to use that behavior.

:::note

In order to perform [authorization](../../references/glossary.md#authorization) filtering in this way, the data source must allow filters to be logically combined with AND, OR, and NOT operators. The [conditional decisions](../../references/glossary.md#conditional-decision-permission-plugin) returned by the permissions framework use a [nested object](https://backstage.io/api/stable/types/_backstage_plugin-permission-common.PermissionCriteria.html) to combine [conditions](../../references/glossary.md#condition-permission-plugin). If you're implementing a filter API from scratch, we recommend using the same shape for ease of interoperability. If not, you'll need to implement a function which transforms the nested object into your own format.

:::

## Creating the read permission

Let's add another permission to the plugin.

```ts title="plugins/todo-list-backend/src/service/permissions.ts"
import { createPermission } from '@backstage/plugin-permission-common';

export const TODO_LIST_RESOURCE_TYPE = 'todo-item';

export const todoListCreatePermission = createPermission({
  name: 'todo.list.create',
  attributes: { action: 'create' },
});

export const todoListUpdatePermission = createPermission({
  name: 'todo.list.update',
  attributes: { action: 'update' },
  resourceType: TODO_LIST_RESOURCE_TYPE,
});

/* highlight-add-start */
export const todoListReadPermission = createPermission({
  name: 'todos.list.read',
  attributes: { action: 'read' },
  resourceType: TODO_LIST_RESOURCE_TYPE,
});
/* highlight-add-end */

export const todoListPermissions = [
  todoListCreatePermission,
  todoListUpdatePermission,
  /* highlight-add-start */
  todoListReadPermission,
  /* highlight-add-end */
];
```

## Using conditional policy decisions

As usual, we'll start by updating the permission integration to include the new permission:

```ts title="plugins/todo-list-backend/src/plugin.ts"
import {
  TODO_LIST_RESOURCE_TYPE,
  todoListCreatePermission,
  todoListUpdatePermission,
  /* highlight-add-next-line */
  todoListReadPermission,
} from '@internal/plugin-todo-list-common';

// ...

permissionsRegistry.addResourceType({
  resourceRef: todoListPermissionResourceRef,
  /* highlight-remove-next-line */
  permissions: [todoListCreatePermission, todoListUpdatePermission],
  /* highlight-add-next-line */
  permissions: [
    todoListCreatePermission,
    todoListUpdatePermission,
    todoListReadPermission,
  ],
  rules: Object.values(rules),
  getResources: async resourceRefs => {
    return Promise.all(resourceRefs.map(getTodo));
  },
});
```

So far we've only used the `PermissionsService.authorize` method, which will evaluate conditional decisions before returning a result. In this step, we want to evaluate conditional decisions within our plugin, so we'll use `PermissionsService.authorizeConditional` instead.

```ts title="plugins/todo-list-backend/src/service/router.ts"
/* highlight-add-start */
import {
  createConditionTransformer,
  ConditionTransformer,
} from '@backstage/plugin-permission-node';
/* highlight-add-end */
/* highlight-remove-next-line */
import { add, getAll, getTodo, update } from './todos';
/* highlight-add-next-line */
import { add, getAll, getTodo, TodoFilter, update } from './todos';
/* highlight-add-next-line */
import { todoListPermissionResourceRef } from './rules';
import {
  todoListCreatePermission,
  todoListUpdatePermission,
  /* highlight-add-next-line */
  todoListReadPermission,
} from '@internal/plugin-todo-list-common';

// ...

/* highlight-add-start */
const transformConditions = createConditionTransformer(
  permissionsRegistry.getPermissionRuleset(todoListPermissionResourceRef)
);
/* highlight-add-end */

/* highlight-remove-next-line */
router.get('/todos', async (_req, res) => {
/* highlight-add-start */
router.get('/todos', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });

  const decision = (
    await permissions.authorizeConditional([{ permission: todoListReadPermission }], {
      credentials,
    })
  )[0];

  if (decision.result === AuthorizeResult.DENY) {
    throw new NotAllowedError('Unauthorized');
  }

  if (decision.result === AuthorizeResult.CONDITIONAL) {
    const filter = transformConditions(decision.conditions);
    res.json(getAll(filter));
  } else {
    res.json(getAll());
  }
/* highlight-add-end */
  /* highlight-remove-next-line */
  res.json(getAll());
});
```

To make the process of handling conditional decisions easier, the permission framework provides a `createConditionTransformer` helper. This function accepts an array of permission [rules](../../references/glossary.md#rule-permission-plugin), and returns a transformer function which converts the conditions to the format needed by the plugin using the `toQuery` method defined on each rule.

Since `TodoFilter` used in our plugin matches the structure of the conditions object, we can directly pass the output of our condition transformer. If the filters were structured differently, we'd need to transform it further before passing it to the api.

## Test the authorized read endpoint

Let's update our [permission policy](../../references/glossary.md#policy-permission-plugin) to return a conditional result whenever a `todoListReadPermission` permission is received. In this case, we can reuse the decision returned for the `todoListUpdatePermission`. Update the `CustomPolicy` class in the permission policy module created during the [Getting Started](../getting-started.md) steps:

```ts
import {
  AuthorizeResult,
  PolicyDecision,
  isPermission,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import { UserInfoService } from '@backstage/backend-plugin-api';
import {
  todoListCreatePermission,
  todoListUpdatePermission,
  /* highlight-add-next-line */
  todoListReadPermission,
} from '@internal/plugin-todo-list-common';
import {
  todoListConditions,
  createTodoListConditionalDecision,
} from '@internal/plugin-todo-list-backend';

export class CustomPolicy implements PermissionPolicy {
  constructor(private readonly userInfo: UserInfoService) {}

  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, todoListCreatePermission)) {
      return {
        result: AuthorizeResult.ALLOW,
      };
    }

    /* highlight-remove-next-line */
    if (isPermission(request.permission, todoListUpdatePermission)) {
    /* highlight-add-start */
    if (
      isPermission(request.permission, todoListUpdatePermission) ||
      isPermission(request.permission, todoListReadPermission)
    ) {
    /* highlight-add-end */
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

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

Once the changes to the permission policy are saved, the UI should show only the todo items you've created.
