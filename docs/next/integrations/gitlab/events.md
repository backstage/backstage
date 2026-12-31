> For the complete documentation index, see [llms.txt](/llms.txt)

# GitLab Events

> Route GitLab webhook events to event-specific topics in Backstage

The GitLab module for the Backstage events backend connects GitLab webhooks to Backstage features:

- [GitLab Discovery](https://backstage.io/docs/integrations/gitlab/discovery.md) reacts to `gitlab.push` events to update catalog entities when repositories change.
- [GitLab Organizational Data](https://backstage.io/docs/integrations/gitlab/org.md) listens to events such as `gitlab.user_add_to_group` and `gitlab.group_create` to keep `User` and `Group` entities in sync.

The module registers both an event router and an HTTP webhook token validator at `/api/events/http/gitlab`. The router subscribes to the generic `gitlab` topic and republishes events to more specific sub-topics using `$.object_kind` (falling back to `$.event_name`) from the payload.

Examples:

| Payload field value | Topic                      |
| ------------------- | -------------------------- |
| `push`              | `gitlab.push`              |
| `merge_request`     | `gitlab.merge_request`     |
| `user_add_to_group` | `gitlab.user_add_to_group` |

See the [GitLab webhook events documentation](https://docs.gitlab.com/user/project/integrations/webhook_events/) for all supported event types.

## Installation

Add the module package to your backend (along with `@backstage/plugin-events-backend` if you haven't installed it yet):

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-events-backend-module-gitlab
```

Add the module to your backend initialization. The default export registers both the event router and the webhook token validator:

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
backend.add(import('@backstage/plugin-events-backend-module-gitlab'));
```

## Configuration

Webhook authentication is secure by default. Requests to the module's endpoint `/api/events/http/gitlab` without a configured `webhookSecret` return an HTTP 403 Forbidden status.

This only covers the module's own endpoint. Routes created solely through `events.http.topics` have no validator attached and still accept unauthenticated requests.

Add the following to your `app-config.yaml`:

```yaml title="app-config.yaml"
events:
  modules:
    gitlab:
      webhookSecret: ${GITLAB_WEBHOOK_SECRET}
```

Set `GITLAB_WEBHOOK_SECRET` to the same value you enter in GitLab's **Secret token** field. Backstage validates incoming requests against the `X-Gitlab-Token` header. See the [GitLab webhooks documentation](https://docs.gitlab.com/user/project/integrations/webhooks/#create-a-webhook) for details.

### Development and testing

For development or testing environments where a webhook secret cannot be configured, you can set `dangerouslyAllowUnauthenticatedEvents: true` as an explicit escape hatch under the module configuration:

```yaml title="app-config.yaml"
events:
  modules:
    gitlab:
      dangerouslyAllowUnauthenticatedEvents: true
```

:::warning
Only use `dangerouslyAllowUnauthenticatedEvents: true` for development or testing. Never enable this option in production environments.
:::

## Configuring GitLab Webhooks

To send events from GitLab to Backstage:

1. In your GitLab project or group, go to **Settings → Webhooks** and create a new webhook.
2. Set **URL** to `https://<your-backstage-host>/api/events/http/gitlab`.
3. Set **Secret token** to the same value as `GITLAB_WEBHOOK_SECRET`. (This module validates the `X-Gitlab-Token` header from the **Secret token** field rather than a signing token.)
4. Under **Trigger**, enable the events your Backstage features need:
   - **Push events** (`push`) for [GitLab Discovery](https://backstage.io/docs/integrations/gitlab/discovery.md).

For [GitLab Organizational Data](https://backstage.io/docs/integrations/gitlab/org.md) on self-managed GitLab instances, configure a system hook instead under **Admin → System Hooks** using the same URL and secret token, and enable `group_create`, `group_destroy`, `group_rename`, `user_create`, `user_destroy`, `user_add_to_group`, and `user_remove_from_group`. See the [GitLab system hooks documentation](https://docs.gitlab.com/administration/system_hooks/) for details.

For general webhook options and delivery troubleshooting, see the [GitLab webhooks documentation](https://docs.gitlab.com/user/project/integrations/webhooks/).
