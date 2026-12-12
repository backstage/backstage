> For the complete documentation index, see [llms.txt](/llms.txt)

# Integrating with the Permission framework

> Restrict plugin resources using ownership from the Backstage Software Catalog

## Permissions

### What is the Permission framework?

The [Backstage permissions framework](https://backstage.io/docs/permissions/overview.md) answers
questions such as "may this user read this TODO?" The todo plugin represents
that question as a
[permission](https://backstage.io/docs/permissions/concepts.md#permission) named `todo.read`.
The Backstage app provides a
[**permission policy**](https://backstage.io/docs/permissions/concepts.md#policy) that decides
who is allowed.

A policy can allow the request, deny it, or return a
[condition](https://backstage.io/docs/permissions/concepts.md#conditional-decisions). A
condition means "allow the request only for matching TODOs." This guide uses a
condition that keeps TODOs connected to Components owned by the signed-in
user's Groups.

The check works like this:

```text
Groups the user belongs to
  -> Components owned by those Groups
  -> TODOs connected to those Components
```

The same `todo.read` check protects the todo API, the **Todos** tab on a
Component page, Search results, and links from Notifications.

## Restricting TODOs to catalog owners

### Prerequisites

Before starting, complete [Catalog](https://backstage.io/docs/golden-path/plugins/integrations/catalog.md). Each TODO must have a
consistently formatted `forEntityRef`, and the todo backend must be able to list
records for one Component.

The example also assumes that the app has a permission backend and a policy
module as described in [Getting started with permissions](https://backstage.io/docs/permissions/getting-started.md).

### What to expect

You will:

1. Give the read operation the name `todo.read`.
2. Create a rule that recognizes TODOs connected to an allowed Component.
3. Register that rule with the todo backend.
4. Apply the rule whenever the backend returns TODOs.
5. Tell the app that users may read TODOs for Components their Groups own.
6. Apply the same ownership check when users create TODOs.
7. Test the result with an owner and a non-owner.

Create a common package for the todo plugin. It holds the permission definition
that the backend, the app, and later chapters all import:

```shell
yarn new --select plugin-common-library --option pluginId=todo --option owner=
```

`yarn new` does not add a library to the packages that use it, so add the
permission packages and install the common package where it is imported:

```shell
yarn workspace @internal/backstage-plugin-todo-common add @backstage/plugin-permission-common
yarn workspace @internal/backstage-plugin-todo-backend add @backstage/plugin-permission-common @backstage/plugin-permission-node @internal/backstage-plugin-todo-common
yarn workspace backend add @backstage/catalog-model @backstage/plugin-catalog-node @internal/backstage-plugin-todo-common
```

### Step 1: Define the permission

Create the shared permission definition:

```ts title="plugins/todo-common/src/permissions.ts"
import { createPermission } from '@backstage/plugin-permission-common';

export const TODO_RESOURCE_TYPE = 'todo-item';

export const todoReadPermission = createPermission({
  name: 'todo.read',
  attributes: { action: 'read' },
  resourceType: TODO_RESOURCE_TYPE,
});

export const todoPermissions = [todoReadPermission];
```

Export it from the common package:

```ts title="plugins/todo-common/src/index.ts"
export * from './permissions';
```

The `createdBy` field still records who created a TODO, but it does not grant
access. A user may read a TODO only when their Group owns the Component named by
`todo.forEntityRef`.

### Step 2: Define the Component rule

The app policy will produce a list of Components the current user may access.
This [rule](https://backstage.io/docs/permissions/concepts.md#resources-and-rules) checks whether
a TODO's `forEntityRef` appears in that list. It can check one TODO in memory or
turn the same check into a database query.

```ts title="plugins/todo-backend/src/rules.ts"
import type { AuthService } from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import type { catalogServiceRef } from '@backstage/plugin-catalog-node';
import {
  createPermissionResourceRef,
  createPermissionRule,
} from '@backstage/plugin-permission-node';
import { TODO_RESOURCE_TYPE } from '@internal/backstage-plugin-todo-common';
import * as z from 'zod';
import type { TodoItem } from './services/TodoListService';

export type TodoQuery = {
  key: 'for_entity_ref';
  values: string[];
};

export const todoResourceRef = createPermissionResourceRef<
  TodoItem,
  TodoQuery
>().with({
  pluginId: 'todo',
  resourceType: TODO_RESOURCE_TYPE,
});

// Must match the placeholder the Catalog chapter's migration assigned to
// TODOs that have no real Component. Anyone could register a Component with
// this name, so the rule must never treat it as an owned Component.
export const UNASSIGNED_ENTITY_REF =
  'component:default/legacy-todo-without-entity';

// The one place that decides which Components a user owns. The app policy
// uses it for reads and the create route uses it for writes, so the two can
// never disagree about what a user is allowed to see.
export async function listOwnedEntityRefs(options: {
  catalog: typeof catalogServiceRef.T;
  auth: AuthService;
  ownershipEntityRefs: string[];
}): Promise<string[]> {
  // An empty filter value would match every entity, so own nothing instead.
  if (options.ownershipEntityRefs.length === 0) {
    return [];
  }
  const credentials = await options.auth.getOwnServiceCredentials();
  const { items } = await options.catalog.getEntities(
    {
      filter: { 'relations.ownedBy': options.ownershipEntityRefs },
      fields: ['kind', 'metadata.namespace', 'metadata.name'],
    },
    { credentials },
  );
  return items
    .map(stringifyEntityRef)
    .filter(ref => ref !== UNASSIGNED_ENTITY_REF);
}

export const hasEntityRef = createPermissionRule({
  name: 'HAS_ENTITY_REF',
  description: 'Allow TODOs that reference one of the supplied entities',
  resourceRef: todoResourceRef,
  paramsSchema: z.object({
    entityRefs: z.array(z.string()).describe('Allowed Catalog entity refs'),
  }),
  apply(todo, { entityRefs }) {
    return (
      todo.forEntityRef !== UNASSIGNED_ENTITY_REF &&
      entityRefs.includes(todo.forEntityRef)
    );
  },
  toQuery({ entityRefs }) {
    return {
      key: 'for_entity_ref',
      values: entityRefs.filter(ref => ref !== UNASSIGNED_ENTITY_REF),
    };
  },
});

export const rules = { hasEntityRef };
```

`apply` checks one TODO that has already been loaded. `toQuery` creates the
equivalent database filter when the backend is loading a list of TODOs. Both
must allow the same records.

### Step 3: Register TODOs with the permission framework

In permission terminology, a [**resource**](https://backstage.io/docs/permissions/concepts.md#resources-and-rules) is the item being protected. Register
TODOs as a resource type, along with the permission, rule, and function that
loads a TODO by id:

```ts title="plugins/todo-backend/src/plugin.ts"
import { todoReadPermission } from '@internal/backstage-plugin-todo-common';
import { todoResourceRef, rules } from './rules';

// Inside the plugin init function:
permissionsRegistry.addResourceType({
  resourceRef: todoResourceRef,
  permissions: [todoReadPermission],
  rules: Object.values(rules),
  getResources: async resourceRefs =>
    Promise.all(
      resourceRefs.map(ref =>
        todoList.getTodo({ id: ref }).catch(() => undefined),
      ),
    ),
});
```

Add `coreServices.permissions` and `coreServices.permissionsRegistry` to the
plugin's initialization dependencies and pass both services to `createRouter`.
This registration tells the permission framework how to load a TODO when it
needs to check one specific record.

Create helpers that let the app policy use the `hasEntityRef` rule:

```ts title="plugins/todo-backend/src/conditionExports.ts"
import { createConditionExports } from '@backstage/plugin-permission-node';
import { todoResourceRef, rules } from './rules';

const { conditions, createConditionalDecision } = createConditionExports({
  resourceRef: todoResourceRef,
  rules,
});

export const todoConditions = conditions;
export const createTodoConditionalDecision = createConditionalDecision;
```

Re-export these helpers, and `listOwnedEntityRefs` from the next step, from
`plugins/todo-backend/src/index.ts`.

### Step 4: Apply the permission when returning TODOs

Before a route returns TODOs, ask the permission framework what the signed-in
user may read. The answer may include the Component condition created above:

```ts title="plugins/todo-backend/src/router.ts"
import type { BackstageCredentials } from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { NotAllowedError, NotFoundError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { createConditionTransformer } from '@backstage/plugin-permission-node';
import { todoReadPermission } from '@internal/backstage-plugin-todo-common';
import { todoResourceRef } from './rules';

const transformConditions = createConditionTransformer(
  permissionsRegistry.getPermissionRuleset(todoResourceRef),
);

async function getTodoReadFilter(credentials: BackstageCredentials) {
  const decision = (
    await permissions.authorizeConditional(
      [{ permission: todoReadPermission }],
      { credentials },
    )
  )[0];

  if (decision.result === AuthorizeResult.DENY) {
    throw new NotAllowedError();
  }

  return decision.result === AuthorizeResult.CONDITIONAL
    ? transformConditions(decision.conditions)
    : undefined;
}

router.get('/todos/by-entity/:kind/:namespace/:name', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const entity = await catalog.getEntityByRef(req.params, { credentials });
  if (!entity) {
    throw new NotFoundError('Entity not found');
  }

  const result = await todoList.listTodosForEntity({
    forEntityRef: stringifyEntityRef(entity),
    filter: await getTodoReadFilter(credentials),
  });
  res.json(result);
});
```

Protect the scaffolded `GET /todos` and `GET /todos/:id` routes too. Until you
do, any signed-in user can read every TODO through them, including on the
plugin's `/todo` page. Replace both routes:

```ts title="plugins/todo-backend/src/router.ts"
router.get('/todos', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const result = await todoList.listTodos({
    filter: await getTodoReadFilter(credentials),
  });
  res.json(result);
});

router.get('/todos/:id', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const [decision] = await permissions.authorize(
    [{ permission: todoReadPermission, resourceRef: req.params.id }],
    { credentials },
  );
  if (decision.result !== AuthorizeResult.ALLOW) {
    throw new NotAllowedError();
  }
  res.json(await todoList.getTodo({ id: req.params.id }));
});
```

For `GET /todos/:id`, the framework loads the TODO through `getResources` and
applies the same condition to that one record.

The database query must apply both filters: the Component selected by the page
and the Components allowed by the permission decision. A `TodoQuery` becomes a
Knex `whereIn` clause:

```ts title="plugins/todo-backend/src/services/TodoListService.ts"
async listTodosForEntity(request: {
  forEntityRef: string;
  filter?: PermissionCriteria<TodoQuery>;
}): Promise<{ items: TodoItem[] }> {
  const query = this.#database<TodoDatabaseRow>('todo').where({
    for_entity_ref: request.forEntityRef,
  });

  if (request.filter) {
    this.applyPermissionFilter(query, request.filter);
  }

  const rows = await query.select();
  return { items: rows.map(row => this.fromDatabaseRow(row)) };
}

async listTodos(
  request: { filter?: PermissionCriteria<TodoQuery> } = {},
): Promise<{ items: TodoItem[] }> {
  const query = this.#database<TodoDatabaseRow>('todo');

  if (request.filter) {
    this.applyPermissionFilter(query, request.filter);
  }

  const rows = await query.select();
  return { items: rows.map(row => this.fromDatabaseRow(row)) };
}
```

The `filter` is optional so that a trusted backend caller, such as the Search
indexing route in the next chapter, can still list every TODO. Routes that
serve users must always pass the filter.

Permission conditions can be combined with "and," "or," and "not." Add this
helper to `TodoListService` so every shape produced by the permission framework
becomes the equivalent Knex query:

```ts title="plugins/todo-backend/src/services/TodoListService.ts"
import type { PermissionCriteria } from '@backstage/plugin-permission-common';
import {
  isAndCriteria,
  isNotCriteria,
  isOrCriteria,
} from '@backstage/plugin-permission-node';
import type { Knex } from 'knex';
import type { TodoQuery } from '../rules';

private applyPermissionFilter(
  query: Knex.QueryBuilder,
  filter: PermissionCriteria<TodoQuery>,
  negate = false,
): void {
  if (isNotCriteria(filter)) {
    this.applyPermissionFilter(query, filter.not, !negate);
    return;
  }

  if ('key' in filter) {
    if (negate) {
      query.whereNotIn(filter.key, filter.values);
    } else {
      query.whereIn(filter.key, filter.values);
    }
    return;
  }

  const applyGroup = (subQuery: Knex.QueryBuilder) => {
    if (isOrCriteria(filter)) {
      for (const subFilter of filter.anyOf ?? []) {
        subQuery.orWhere(innerQuery =>
          this.applyPermissionFilter(innerQuery, subFilter),
        );
      }
    } else if (isAndCriteria(filter)) {
      for (const subFilter of filter.allOf ?? []) {
        subQuery.andWhere(innerQuery =>
          this.applyPermissionFilter(innerQuery, subFilter),
        );
      }
    }
  };

  if (negate) {
    query.andWhereNot(applyGroup);
  } else {
    query.andWhere(applyGroup);
  }
}
```

### Step 5: Resolve ownership in the app policy

The todo plugin knows how to filter by Component reference, but it does not
decide who owns a Component. The app policy asks the Catalog which Components
are owned by the signed-in user's Groups, then gives that list to the todo
rule.

```ts title="packages/backend/src/extensions/permissionsPolicyExtension.ts"
import {
  coreServices,
  createBackendModule,
  type AuthService,
} from '@backstage/backend-plugin-api';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import {
  AuthorizeResult,
  isPermission,
  type PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  type PolicyQuery,
  type PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import { policyExtensionPoint } from '@backstage/plugin-permission-node/alpha';
import { todoReadPermission } from '@internal/backstage-plugin-todo-common';
import {
  createTodoConditionalDecision,
  listOwnedEntityRefs,
  todoConditions,
} from '@internal/backstage-plugin-todo-backend';

class CatalogOwnerTodoPolicy implements PermissionPolicy {
  constructor(
    private readonly catalog: typeof catalogServiceRef.T,
    private readonly auth: AuthService,
  ) {}

  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, todoReadPermission)) {
      const ownershipEntityRefs = user?.info.ownershipEntityRefs ?? [];
      if (ownershipEntityRefs.length === 0) {
        return { result: AuthorizeResult.DENY };
      }
      const entityRefs = await listOwnedEntityRefs({
        catalog: this.catalog,
        auth: this.auth,
        ownershipEntityRefs,
      });

      return createTodoConditionalDecision(
        request.permission,
        todoConditions.hasEntityRef({ entityRefs }),
      );
    }

    return { result: AuthorizeResult.ALLOW };
  }
}

export default createBackendModule({
  pluginId: 'permission',
  moduleId: 'catalog-owner-todos',
  register(reg) {
    reg.registerInit({
      deps: {
        auth: coreServices.auth,
        catalog: catalogServiceRef,
        policy: policyExtensionPoint,
      },
      async init({ auth, catalog, policy }) {
        policy.setPolicy(new CatalogOwnerTodoPolicy(catalog, auth));
      },
    });
  },
});
```

A new app registers
`@backstage/plugin-permission-backend-module-allow-all-policy`, and the
permission backend accepts only one policy. Remove that registration from
`packages/backend/src/index.ts`, then load the policy module in its place:

```ts
backend.add(import('./extensions/permissionsPolicyExtension'));
```

The final `ALLOW` in this example matches the behavior of the allow-all policy
it replaces, so every permission other than `todo.read` stays allowed. If your
app already uses a custom policy, do not replace it with this example. Instead,
add the `todo.read` branch to that policy and keep its existing decisions for
other permissions.

The policy asks the Catalog for the current owners each time it makes this
decision. If a Component moves to another Group, access changes without
updating any TODO records.

### Step 6: Protect TODO creation

A new TODO does not exist yet, so the app cannot apply `todo.read` to it.
Instead, look up the selected Component first and confirm that the signed-in
user belongs to one of its owning Groups. Only then create the TODO:

```ts title="plugins/todo-backend/src/router.ts"
router.post('/todos', async (req, res) => {
  const parsed = todoSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new InputError(parsed.error.toString());
  }

  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const entity = await catalog.getEntityByRef(parsed.data.entityRef, {
    credentials,
  });
  if (!entity) {
    throw new NotFoundError('Entity not found');
  }

  // Use the same lookup as the read policy. Anything the user may create is
  // then something the user may read back, and the placeholder is excluded.
  const { ownershipEntityRefs } = await userInfo.getUserInfo(credentials);
  const ownedEntityRefs = await listOwnedEntityRefs({
    catalog,
    auth,
    ownershipEntityRefs,
  });
  if (!ownedEntityRefs.includes(stringifyEntityRef(entity))) {
    throw new NotAllowedError(
      'Only the owning Group may create TODOs for this entity',
    );
  }

  const result = await todoList.createTodo(parsed.data, { credentials });
  res.status(201).json(result);
});
```

Export `listOwnedEntityRefs` from `rules.ts` and import it here, together with
`stringifyEntityRef` from `@backstage/catalog-model`. Add
`userInfo: coreServices.userInfo` and `auth: coreServices.auth` to the plugin
dependencies, and pass both into `createRouter`.

The policy and this route call the same function, so a TODO that creation
accepts is always one the creator can read back. The function drops the
placeholder from the Catalog chapter, so a user who registers a Component with
that name cannot reach TODOs that were never assigned to a real Component. The
route compares the loaded entity's canonical reference, not the request string,
because shorthand such as `component:legacy-todo-without-entity` resolves to the
same Component.

This check reads ownership from the Component in the Catalog. The TODO continues
to store only `forEntityRef`; it does not store a second copy of the owner.
Other features, such as Scaffolder, must pass along the signed-in user's
identity so this same creation check can protect every entry point.

### Step 7: Verify owner-based access

Use a component whose `ownedBy` relation points to a known Group.

Run the checks in two passes with the guest provider. First, make the guest
resolve to the `guest` User in the Catalog, which belongs to the `guests` Group:

```yaml title="app-config.local.yaml"
auth:
  providers:
    guest:
      userEntityRef: user:default/guest
```

Use a Component owned by `group:default/guests` for the owner checks. For the
non-owner checks, change the same configuration to an identity with no
ownership references:

```yaml title="app-config.local.yaml"
auth:
  providers:
    guest:
      userEntityRef: user:development/non-owner
      ownershipEntityRefs: []
```

Restart Backstage and sign in again after each configuration change so the new
identity is used. If your app already has multiple real sign-in identities, use
an owner and non-owner instead of changing the guest configuration.

1. Sign in as a member of the owning Group and create a TODO with the
   component's ref.
2. Open the component's **Todos** tab and confirm the TODO appears.
3. Open the same page as a user outside the Group and confirm the TODO does not
   appear.
4. Request the TODO directly as the non-owner and confirm access is denied.
5. As the non-owner, open the plugin's `/todo` page and confirm that none of
   the owner's TODOs appear. Then list TODOs from the terminal:

   ```shell
   curl -i http://localhost:7007/api/todo/todos \
     -H "Authorization: Bearer $(curl -s http://localhost:7007/api/auth/guest/refresh | jq -r '.backstageIdentity.token')"
   ```

   The response is either `403` or `{"items":[]}`. It must not contain the
   owner's TODO.

6. Try to create a TODO for the component as the non-owner and confirm the
   request is denied.
7. Change the component to another owning Group and refresh the Catalog entity.
   Confirm the previous owner can no longer read the TODO and a member of the
   new owning Group can.

The last check confirms that creating a TODO does not grant permanent access.
Current Catalog ownership controls both reads and creation.

### What you did

You taught the permission framework what `todo.read` means for the todo plugin.
Every route now applies the same rule to TODO lists and individual TODOs, and
the Catalog's current ownership decides who may read or create them.

Creating a TODO does not grant permanent access. When a Component moves to
another owning Group, access moves with it.

## Next step

The TODO API now has one authorization contract based on `forEntityRef`. In
[Search](https://backstage.io/docs/golden-path/plugins/integrations/search.md), you will reuse `todo.read` so unauthorized TODOs are
removed from search results as well.
