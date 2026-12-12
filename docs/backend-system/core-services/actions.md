> For the complete documentation index, see [llms.txt](/llms.txt)

# Actions (alpha)

> Documentation for the Actions Service

## Overview

The Actions Service is a core service that provides a standardized interface for discovering and executing registered actions within Backstage backend plugins. This service acts as the consumer-facing API for actions that have been registered through the Actions Registry Service, allowing plugins to list available actions and invoke them with proper authentication and input validation.

## How it Works

The Actions Service implements the `ActionsService` interface, which provides two primary methods:

- **`list()`:** Retrieves all available actions with their complete metadata, including any declared secrets schema
- **`invoke()`:** Executes a specific action by ID with provided input data and optional secrets

The service works in conjunction with the [Actions Registry Service](https://backstage.io/docs/backend-system/core-services/actions-registry.md), where actions are registered by plugins and then made available for discovery and execution through this service.

## Action Identification

Actions are identified using a unique ID that follows a specific format:

- All action IDs are prefixed with the plugin ID that registered them, following the pattern `pluginId:actionName`
- An action named `fetch-user-info` registered by the `catalog` plugin would have the ID `catalog:fetch-user-info`
- When using the `actionsRegistryServiceMock`, the plugin ID prefix will be `test:`

This naming convention ensures that action names are globally unique across all plugins and provides clear ownership identification.

## Configuration

### Restricting action sources by plugin

The `pluginSources` configuration limits which plugins are allowed to register actions.

```yaml
backend:
  actions:
    pluginSources:
      - catalog
```

### Filtering actions

In addition to plugin-level restrictions, the Actions Service supports filtering actions using include and exclude rules. This allows fine-grained control over which actions are exposed or runnable in a Backstage instance.

Actions can be filtered by `id` (using glob patterns) or by their `attributes` (`destructive`, `readOnly`, or `idempotent`).

**How filter rules are evaluated:**

- Within a single rule, `id` and `attributes` are combined with AND logic
- Multiple rules in the same `include` or `exclude` array are combined with OR logic

#### Include specific actions

```yaml
backend:
  actions:
    filter:
      include:
        # Include all catalog actions that are non-destructive
        - id: 'catalog:*'
          attributes:
            destructive: false
        # OR include all fetch actions from any plugin
        - id: '*:fetch-*'
```

#### Exclude specific actions

```yaml
backend:
  actions:
    filter:
      exclude:
        # Exclude all delete actions from any plugin
        - id: '*:delete-*'
        # OR exclude all destructive actions
        - attributes:
            destructive: true
```

### Permissions

Actions registered with a `visibilityPermission` field are automatically checked against the permissions framework. When listing actions, any actions denied by the active permission policy are filtered out of the results. When invoking a denied action, a `404 Not Found` error is returned. See the [Actions Registry Permissions](https://backstage.io/docs/backend-system/core-services/actions-registry.md#permissions) documentation for how to configure permissions on actions.

## Using the Service

### Listing Available Actions

Here's an example of how to list all available actions:

```typescript
import { ActionsService } from '@backstage/backend-plugin-api';

export async function listAvailableActions(
  actionsService: ActionsService,
  credentials: BackstageCredentials,
) {
  try {
    const { actions } = await actionsService.list({ credentials });

    console.log(`Found ${actions.length} available actions:`);

    actions.forEach(action => {
      console.log(`- ${action.id}: ${action.title}`);
      console.log(`  Description: ${action.description}`);
      console.log(`  Attributes: ${JSON.stringify(action.attributes)}`);

      if (action.schema.input) {
        console.log(
          `  Input Schema: ${JSON.stringify(action.schema.input, null, 2)}`,
        );
      }
    });

    return actions;
  } catch (error) {
    console.error('Failed to list actions:', error);
    throw error;
  }
}
```

### Invoking an Action

Here's an example of how to execute a specific action:

```typescript
import { ActionsService } from '@backstage/backend-plugin-api';

export async function executeAction(
  actionsService: ActionsService,
  actionId: string,
  input: JsonObject,
  credentials: BackstageCredentials,
  secrets?: JsonObject,
) {
  try {
    const { output } = await actionsService.invoke({
      id: actionId,
      input,
      secrets,
      credentials,
    });

    console.log(`Action ${actionId} executed successfully`);
    console.log('Output:', JSON.stringify(output, null, 2));

    return output;
  } catch (error) {
    console.error(`Failed to execute action ${actionId}:`, error);
    throw error;
  }
}

// Example usage
async function fetchUserInfo(
  actionsService: ActionsService,
  credentials: BackstageCredentials,
) {
  const output = await executeAction(
    actionsService,
    'catalog:fetch-user-info', // Note: Action ID includes plugin prefix
    {
      userRef: 'user:default/john.doe',
      includeGroups: true,
    },
    credentials,
  );

  return output;
}
```

## Invoking Actions with Secrets

Some actions declare a `secrets` schema for external credentials they need from the end user. You can discover which actions require secrets by inspecting the `schema.secrets` field in the action metadata returned by `list()`. When invoking an action that requires secrets, pass them alongside the input:

```typescript
const { actions } = await actionsService.list({ credentials });
const action = actions.find(a => a.id === 'my-plugin:create-issue');

if (action?.schema.secrets) {
  // This action needs secrets — collect them from the user first
  const { output } = await actionsService.invoke({
    id: action.id,
    input: { repo: 'backstage/backstage', title: 'My issue' },
    secrets: { githubToken: collectedToken },
    credentials,
  });
}
```

If you provide secrets to an action that does not declare a secrets schema, the invocation is rejected with an `InputError`. Similarly, omitting required secrets results in an `InputError`.

For more details on how to declare secrets in an action, see the [Actions Registry Secrets](https://backstage.io/docs/backend-system/core-services/actions-registry.md#secrets) documentation.

## Best Practices

For comprehensive guidance on action design, naming conventions, and schema design, see the [Actions Registry Best Practices](https://backstage.io/docs/backend-system/core-services/actions-registry.md#best-practices) documentation.
