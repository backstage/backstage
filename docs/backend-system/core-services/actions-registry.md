---
id: actions-registry
title: Actions Registry (alpha)
sidebar_label: Actions Registry (alpha)
description: Documentation for the Actions Registry Service
---

## Overview

The Actions Registry Service is a core service designed to provide a distributed registry for actions that can be executed within Backstage backend plugins. This service allows plugins to register reusable actions with well-defined schemas and execution logic, promoting consistency and reusability across the Backstage ecosystem.

## Action Structure

Pass [Standard Schema objects](#using-standard-schema) directly to `register`. Existing Zod v3 callbacks still work but are deprecated.

### Required Properties

- **`name`:** A unique identifier for the action (string)
- **`title`:** A human-readable title for the action (string)
- **`description`:** A detailed description of what the action does (string)
- **`schema`:** Object containing schema definitions
  - **`input`:** Validates the input from the caller
  - **`output`:** Validates the result from the action
  - **`secrets`:** Validates [secrets](#secrets) from the caller, if the action requires them
- **`action`:** The async function that executes the action logic

### Optional Properties

- **`visibilityPermission`:** A `BasicPermission` that controls visibility and access to the action through the permissions framework. See [Permissions](#permissions) below.
- **`attributes`:** Object containing behavioral flags:
  - **`destructive`:** Boolean indicating if the action modifies or deletes data
  - **`idempotent`:** Boolean indicating if running the action multiple times produces the same result
  - **`readOnly`:** Boolean indicating if the action only reads data without modifications

### Action Context

When an action is executed, it receives a context object containing:

- **`input`:** The validated input data matching the defined input schema
- **`secrets`:** The validated secrets data matching the defined secrets schema, or `undefined` if no secrets schema is declared
- **`logger`:** A LoggerService instance for logging within the action
- **`credentials`:** BackstageCredentials for authentication and authorization
- **`signal`:** An `AbortSignal` that the registry aborts when the caller disconnects.

Pass a signal to `actions.invoke({ id, input, credentials, signal })` to cancel a request. Inside the action, pass the context signal to operations such as `fetch(url, { signal })` or call `signal.throwIfAborted()` between steps. If the caller cancels during execution, the registry discards the result. Cancellation does not undo completed changes.

## Using the Service

### Registering an Action

Here's an example of how to register an action with the Actions Registry Service:

```typescript
import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';

export function registerMyActions(actionsRegistry: ActionsRegistryService) {
  // Register a simple read-only action
  actionsRegistry.register({
    name: 'fetch-user-info',
    title: 'Fetch User Information',
    description: 'Retrieves user information from the catalog',
    schema: {
      input: z =>
        z.object({
          userRef: z.string(),
          includeGroups: z.boolean().optional(),
        }),
      output: z =>
        z.object({
          user: z.object({
            name: z.string(),
            email: z.string(),
            groups: z.array(z.string()).optional(),
          }),
        }),
    },
    attributes: {
      readOnly: true,
      idempotent: true,
    },
    action: async ({ input, logger, credentials }) => {
      logger.info(`Fetching user info for ${input.userRef}`);

      // Perform the action logic here
      const user = await fetchUserFromCatalog(input.userRef, credentials);

      return {
        output: {
          user: {
            name: user.name,
            email: user.email,
            groups: input.includeGroups ? user.groups : undefined,
          },
        },
      };
    },
  });

  // Register a destructive action
  actionsRegistry.register({
    name: 'delete-entity',
    title: 'Delete Entity',
    description: 'Removes an entity from the catalog',
    schema: {
      input: z =>
        z.object({
          entityRef: z.string(),
          force: z.boolean().optional(),
        }),
      output: z =>
        z.object({
          deletedEntities: z.array(z.string()),
        }),
    },
    attributes: {
      destructive: true,
      idempotent: false,
    },
    action: async ({ input, logger, credentials }) => {
      logger.warn(`Deleting entity ${input.entityRef}`);

      // Perform the deletion logic here
      const { deletedEntities } = await deleteEntityFromCatalog(
        input.entityRef,
        input.force,
        credentials,
      );

      return {
        output: deletedEntities,
      };
    },
  });
}
```

### Using Standard Schema

Pass schemas directly to `register` if they support [Standard Schema validation and Standard JSON Schema conversion](https://standardschema.dev/) to draft-07. The input, output, and secrets must describe JSON objects. Use the same registration style for all three.

The registry requires `type: "object"` at the root of the input JSON Schema so that [MCP clients](../../ai/mcp-actions.md) can discover the action. If your library generates a root `$ref` or `anyOf`, use that schema for a field inside an object.

If you provide a custom registry, check for `~standard` on the input schema before treating it as a Zod callback. Some schemas, including Effect schemas, are functions. Check for a validator and a JSON Schema converter at registration. Use the input converter for input and secrets and the output converter for output.

When you migrate a plugin, remove explicit type arguments from `register<Input, Output, Secrets>(...)`. The registry infers the types from the `schema` field. Upgrade the backend registry before deploying plugins that pass schemas directly.

If you use `ActionsRegistryActionOptions`, `ActionsRegistryActionContext`, or `ActionsRegistryActionExample` directly, pass the type of the entire `schema` object as the single type argument. For example, use `ActionsRegistryActionOptions<typeof schema>`.

This action uses Zod 4 to convert a string from the caller into a number. The caller sends `{ "days": "2" }` and receives `{ "hours": 48 }` as the action output.

```typescript
import type { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import { z } from 'zod/v4';

export function registerActions(registry: ActionsRegistryService) {
  registry.register({
    name: 'days-to-hours',
    title: 'Convert days to hours',
    description: 'Convert a duration in days to hours.',
    attributes: { readOnly: true },
    schema: {
      input: z.object({ days: z.string().pipe(z.coerce.number()) }),
      output: z.object({ hours: z.number() }),
    },
    action: async ({ input }) => ({ output: { hours: input.days * 24 } }),
  });
}
```

The registry awaits validation before it passes input and secrets to the handler. It also validates the handler's output before it returns the result to the caller. If a schema transforms a value, action discovery and examples describe the values the caller sends and receives.

Keep transforms free of side effects. Some schema libraries can run an asynchronous transform more than once. Report invalid data through the library's validation issues and keep secret values out of error messages.

### Accessing the Service in a Plugin

To use the Actions Registry Service in your plugin, access it through dependency injection:

```typescript
import {
  createBackendPlugin,
  coreServices,
} from '@backstage/backend-plugin-api';
import { actionsRegistryServiceRef } from '@backstage/backend-plugin-api/alpha';

export const myPlugin = createBackendPlugin({
  pluginId: 'my-plugin',
  register(env) {
    env.registerInit({
      deps: {
        actionsRegistry: actionsRegistryServiceRef,
        logger: coreServices.logger,
      },
      async init({ actionsRegistry, logger }) {
        logger.info('Registering actions...');
        registerMyActions(actionsRegistry);
        logger.info('Actions registered successfully');
      },
    });
  },
});
```

## Permissions

Actions can optionally declare a `visibilityPermission` to control visibility and access through the Backstage permissions framework. The `visibilityPermission` must be a `BasicPermission` (not a resource permission). When set, the action is only visible in listings and accessible by callers who are authorized.

When accessed via the Actions Service or the `/.backstage/actions/v1/...` HTTP endpoints, actions that are denied by the permission policy are filtered from list results and return a `404 Not Found` on invocation, as if they don't exist.

Permissions declared on actions are automatically registered with the `PermissionsRegistryService` so they appear in the permission policy system.

### Discovering action capability

Backend services can determine whether a plugin has registered actions by
requesting `GET /.backstage/actions/v1/status` from that plugin with service
credentials. The response contains a `hasActions` boolean.

The status reflects whether the plugin has registered any actions. It does not
depend on `backend.actions.pluginSources`, `backend.actions.filter`, or
caller-specific visibility permissions and does not expose action metadata.
Only service principals can access this endpoint.

### Adding a Permission to an Action

```typescript
import { createPermission } from '@backstage/plugin-permission-common';

// Define a permission for your action
const myDeletePermission = createPermission({
  name: 'my-plugin.actions.deleteEntity',
  attributes: { action: 'delete' },
});

actionsRegistry.register({
  name: 'delete-entity',
  title: 'Delete Entity',
  description: 'Removes an entity from the catalog',
  visibilityPermission: myDeletePermission,
  schema: {
    input: z => z.object({ entityRef: z.string() }),
    output: z => z.object({ deleted: z.boolean() }),
  },
  action: async ({ input }) => {
    // action logic
    return { output: { deleted: true } };
  },
});
```

Actions without a `visibilityPermission` field remain visible and accessible by all callers, preserving backwards compatibility.

## Secrets

Actions can declare a `secrets` schema to request external credentials from the end user, such as API tokens, personal access tokens, or other sensitive values that are not part of Backstage's own authentication system. Secrets are kept separate from the input schema so they never appear in tool definitions or LLM context when actions are exposed as MCP tools.

### Declaring a Secrets Schema

Declare `schema.secrets` the same way as `schema.input`. Pass the schema directly or use a Zod callback as shown below.

```typescript
actionsRegistry.register({
  name: 'create-issue',
  title: 'Create GitHub Issue',
  description: 'Creates an issue in a GitHub repository',
  schema: {
    input: z =>
      z.object({
        repo: z.string(),
        title: z.string(),
        body: z.string().optional(),
      }),
    output: z =>
      z.object({
        issueUrl: z.string(),
      }),
    secrets: z =>
      z.object({
        githubToken: z
          .string()
          .describe('GitHub Personal Access Token with repo scope'),
      }),
  },
  attributes: {
    destructive: false,
  },
  action: async ({ input, secrets, credentials }) => {
    const octokit = new Octokit({ auth: secrets.githubToken });

    const { data } = await octokit.issues.create({
      owner: input.repo.split('/')[0],
      repo: input.repo.split('/')[1],
      title: input.title,
      body: input.body,
    });

    return { output: { issueUrl: data.html_url } };
  },
});
```

The `secrets` field in the action context is fully typed based on the declared schema. Actions without a `secrets` schema receive `undefined` for the `secrets` field.

### How Secrets Flow Through the System

The registry returns an `InputError` if required secrets are missing, fail validation, or are supplied to an action that does not declare a secrets schema.

The secrets schema is included in the action metadata returned by the list endpoint, so callers can discover which secrets an action requires before invoking it.

## Best Practices

### Naming Conventions

- **Use kebab-case:** Action names should be in kebab-case (e.g., `fetch-user-info`, `create-repository`)
- **Be Descriptive:** Choose names that clearly describe what the action does
- **Avoid Redundancy:** Don't include plugin names in action names since the plugin context is separate
- **Use Verbs:** Start action names with verbs that describe the operation (e.g., `fetch`, `create`, `delete`, `update`)

## Error Handling

Use error classes from `@backstage/errors` when an action encounters a problem. These errors are recognized by the Actions Service and by consumers such as the [MCP Actions Backend](../../ai/mcp-actions.md), which surface the error message to callers. Unrecognized error types may result in a generic `500 Server Error`.

```ts
import { NotFoundError, NotAllowedError } from '@backstage/errors';

actionsRegistry.register({
  name: 'update-resource',
  title: 'Update Resource',
  description: 'Updates a resource by ID',
  schema: {
    input: z => z.object({ id: z.string() }),
    output: z => z.object({ updated: z.boolean() }),
  },
  attributes: { destructive: false, readOnly: false, idempotent: true },
  action: async ({ input, credentials }) => {
    const resource = await getResource(input.id);

    if (!resource) {
      throw new NotFoundError(`Resource ${input.id} not found`);
    }

    if (!hasPermission(credentials, resource)) {
      throw new NotAllowedError(
        `Insufficient permissions for resource ${input.id}`,
      );
    }

    await updateResource(resource);
    return { output: { updated: true } };
  },
});
```

## Action Attributes Reference

| Attribute     | Type    | Default                                | Description                                                         |
| ------------- | ------- | -------------------------------------- | ------------------------------------------------------------------- |
| `destructive` | boolean | `false` if read-only, otherwise `true` | Indicates the action modifies or deletes data. Use with caution.    |
| `idempotent`  | boolean | `false`                                | Indicates the action can be run multiple times with the same result |
| `readOnly`    | boolean | `false`                                | Indicates the action only reads data without making modifications   |

These attributes help consumers of actions understand their behavior and implement appropriate safeguards, retries, or optimizations based on the action's characteristics.
