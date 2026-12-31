> For the complete documentation index, see [llms.txt](/llms.txt)

# Azure DevOps Events

> Route Azure DevOps webhook events to event-specific topics in Backstage

Set up Azure DevOps service hooks so Backstage can react to events like pushes and pull requests.

:::note
No built-in Backstage plugin listens to `azureDevOps.*` topics yet. The [Azure DevOps Discovery](https://backstage.io/docs/integrations/azure/discovery.md) provider still runs on a schedule rather than reacting to pushes, so use this module when building custom plugins or backend modules that subscribe to Azure DevOps events. See [Azure DevOps Locations](https://backstage.io/docs/integrations/azure/locations.md) to configure the integration itself.
:::

The module registers both an event router and an HTTP webhook validator at `/api/events/http/azureDevOps`. The router subscribes to the generic `azureDevOps` topic and republishes events to more specific sub-topics using the `$.eventType` field in the payload.

Examples:

| `$.eventType`             | Topic                                 |
| ------------------------- | ------------------------------------- |
| `git.push`                | `azureDevOps.git.push`                |
| `git.pullrequest.created` | `azureDevOps.git.pullrequest.created` |

For a complete list of supported webhook event types, see the official [Azure DevOps events](https://learn.microsoft.com/en-us/azure/devops/service-hooks/events?view=azure-devops) documentation.

## Installation

Add the module package to your backend (along with `@backstage/plugin-events-backend`, which serves the `/api/events/http/azureDevOps` endpoint):

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-events-backend @backstage/plugin-events-backend-module-azure
```

Add both to your backend initialization. The default export registers both the event router and the webhook validator:

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
backend.add(import('@backstage/plugin-events-backend-module-azure'));
```

## Configuration

Webhook authentication is secure by default. Requests to the module's endpoint `/api/events/http/azureDevOps` without a configured `webhookSecret` return an HTTP 403 Forbidden status.

This only covers the module's own endpoint. Routes created solely through `events.http.topics` have no validator attached and still accept unauthenticated requests.

Add the following to your `app-config.yaml`:

```yaml title="app-config.yaml"
events:
  modules:
    azureDevOps:
      webhookSecret: ${AZURE_DEVOPS_WEBHOOK_SECRET}
```

Set `AZURE_DEVOPS_WEBHOOK_SECRET` to the same value you send in the `x-ado-webhook-secret` HTTP header from your Azure DevOps service hook subscription.

### Development and testing

For development or testing environments where a webhook secret cannot be configured, you can set `dangerouslyAllowUnauthenticatedEvents: true` as an explicit escape hatch under the module configuration:

```yaml title="app-config.yaml"
events:
  modules:
    azureDevOps:
      dangerouslyAllowUnauthenticatedEvents: true
```

:::warning
Only use `dangerouslyAllowUnauthenticatedEvents: true` for development or testing. Never enable this option in production environments.
:::

## Configuring Azure DevOps Service Hooks

To send events from Azure DevOps to Backstage:

1. In your Azure DevOps project, go to **Project Settings → Service hooks** and create a new **Web Hooks** subscription.
2. Select the trigger event you want (for example, **Code pushed** or **Pull request created**).
3. Set **URL** to `https://<your-backstage-host>/api/events/http/azureDevOps`.
4. Under **HTTP headers**, add `x-ado-webhook-secret:<your-secret>` using the same value as `AZURE_DEVOPS_WEBHOOK_SECRET`. Leave the **Basic authentication** fields empty — this module validates the `x-ado-webhook-secret` header instead.
5. Click **Test** to confirm Backstage accepts the request, then finish creating the subscription.

For additional options and troubleshooting, see the [Azure DevOps webhooks](https://learn.microsoft.com/en-us/azure/devops/service-hooks/services/webhooks?view=azure-devops) documentation.

## Subscribing to Events

To react to routed events from a custom backend module or plugin, inject `eventsServiceRef` from `@backstage/plugin-events-node` and subscribe to the topic you want:

```ts
await events.subscribe({
  id: 'my-azure-devops-subscriber',
  topics: ['azureDevOps.git.push'],
  async onEvent(params) {
    logger.info(`Received ${params.topic}`, {
      eventPayload: params.eventPayload,
    });
  },
});
```
