---
id: mcp-actions
title: MCP Actions Backend
description: The MCP Actions Backend exposes actions registered with the Actions Registry as MCP tools.
---

The MCP Actions Backend exposes [Actions](../backend-system/core-services/actions.md) registered with the [Actions Registry](../backend-system/core-services/actions-registry.md) as MCP tools.

## Installation

This plugin is installed via the `@backstage/plugin-mcp-actions-backend` package. To add it to your backend package, run the following command:

```bash title="From your root directory"
yarn --cwd packages/backend add @backstage/plugin-mcp-actions-backend
```

Then, add the plugin to your backend:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-mcp-actions-backend'));
// ...
backend.start();
```

## Actions Configuration

Populate the `pluginSources` configuration with the list of plugins you want exposed as MCP tools like so:

```yaml
backend:
  actions:
    pluginSources:
      - 'catalog'
      - 'my-custom-plugin'
```

For details on filtering actions, see the [filtering actions documentation](../backend-system/core-services/actions.md#filtering-actions).

## Action Attributes

When registering an action, set the `attributes` field to describe the action's behavior. This allows clients to make informed decisions, for example: warning users before invoking a destructive action, or allowing a read-only action to run without confirmation.

The defaults are conservative. When unset, an action is assumed to be non-idempotent and not read-only. `destructive` defaults to `true` unless `readOnly` is `true`, in which case it defaults to `false`. **Set these explicitly when the defaults do not represent the action's capabilities.**
See the [Action Attributes Reference](../backend-system/core-services/actions-registry.md#action-attributes-reference) for the full attribute definitions and defaults.

## Single MCP Server Name & Description

You can configure the name and description of your Backstage MCP server with the following config:

```yaml title="app-config.yaml"
mcpActions:
  name: 'My Company Backstage' # defaults to "backstage"
  description: 'Tools for managing your software catalog, creating new services from templates, and exploring your developer portal' # optional
```

:::tip
Keep the following in mind when picking the name and description. The description should answer "what can I do with these tools?" from the perspective of an AI agent deciding whether to use this server — not "what is this server?". That means describing Backstage capabilities (catalog, scaffolder, etc.), not the MCP protocol or server identity.
:::

## Server Instructions

You can provide instructions that describe how MCP clients should use the server and its tools. The server returns these instructions to clients during initialization.

```yaml title="app-config.yaml"
mcpActions:
  instructions: 'Inspect existing catalog entities before creating new components.'
```

For named servers, configure instructions separately for each server.

## Namespaced Tool Names

By default, MCP tool names include the plugin ID prefix to avoid collisions across plugins. For example, an action registered as `greet-user` by `my-custom-plugin` is exposed as `my-custom-plugin.greet-user`.

You can disable this if you need the short names for backward compatibility:

```yaml title="app-config.yaml"
mcpActions:
  namespacedToolNames: false
```

## Multiple MCP Servers

By default, the plugin serves a single MCP server at `/api/mcp-actions/v1` that exposes all available actions. You can split actions into multiple focused servers by configuring `mcpActions.servers`, where each key becomes a separate MCP server endpoint.

```yaml title="app-config.yaml"
mcpActions:
  servers:
    catalog:
      name: 'Backstage Catalog'
      description: 'Tools for interacting with the software catalog'
      instructions: 'Inspect catalog entities before making changes.'
      filter:
        include:
          - id: 'catalog:*'
    scaffolder:
      name: 'Backstage Scaffolder'
      description: 'Tools for creating new software from templates'
      instructions: 'Use this server after checking the catalog.'
      filter:
        include:
          - id: 'scaffolder:*'
```

This creates two MCP server endpoints:

- `http://localhost:7007/api/mcp-actions/v1/catalog`
- `http://localhost:7007/api/mcp-actions/v1/scaffolder`

Each server uses include filter rules with glob patterns on action IDs to control which actions are exposed. For example, `id: 'catalog:*'` matches all actions registered by the catalog plugin.

The default server at `/api/mcp-actions/v1` is always available and always exposes every registered action, whether or not `mcpActions.servers` is configured. Named servers are subsets of it, so an action can be exposed on the default server and on any number of named servers at the same time.

### Filter Rules

Include and exclude filter rules support glob patterns on action IDs and attribute matching. Exclude rules take precedence over include rules. When include rules are specified, actions must match at least one include rule to be exposed.

```yaml title="app-config.yaml"
mcpActions:
  servers:
    catalog:
      name: 'Backstage Catalog'
      filter:
        include:
          - id: 'catalog:*'
        exclude:
          - attributes:
              destructive: true
```

## Tool Call Approval

You can require that a user approves a tool call before it runs. The MCP client shows a link to a page in Backstage. The page shows the tool, the MCP client, and the exact arguments. The user approves the call there with a passkey, or declines it.

Tool call approval has the following requirements:

- You must use the [New Frontend System](../frontend-system/architecture/00-index.md).
- MCP clients must sign in with [OAuth](#oauth-authentication). Calls with a static token are rejected if they need approval, because no user can approve them.
- `app.baseUrl` must use HTTPS, or `localhost` for local development. Browsers do not allow passkeys on other origins.

Install the `@backstage/plugin-mcp-actions` frontend plugin:

```bash title="From your root directory"
yarn --cwd packages/app add @backstage/plugin-mcp-actions
```

If you do not use [feature discovery](../frontend-system/architecture/10-app.md#feature-discovery), also add the plugin to the `features` of your app.

Then choose the tool calls that need approval:

```yaml title="app-config.yaml"
mcpActions:
  approvals:
    include:
      - attributes:
          destructive: true
    exclude:
      - id: 'catalog:refresh-*'
```

The rules use the same format as the [filter rules](#filter-rules) of a server, and apply to all servers. Without `include` rules, every tool call needs approval. To require approval for every tool call, set `approvals: {}`, because an empty `approvals:` key turns approval off.

An approval is valid for one run in the next 5 minutes. It is valid only for the same user, MCP client, action, and arguments. A request that nobody answers expires after 15 minutes.

MCP clients that use protocol version `2026-07-28` and support URL elicitation open the approval page for the user. Other clients receive a tool error with the link, and must call the tool again after the user approves.

The links use the default `/mcp-actions` path of the frontend plugin. If you change the path of the page, the links do not work.

### Passkeys

Users register a passkey when they approve their first tool call. Each user has one passkey, which is valid only for tool call approval. To reset a lost passkey, delete the row of the user from the `passkeys` table in the `mcp-actions` plugin database.

:::warning
Approval applies only to calls through the MCP server. It does not replace permissions. A program that has the Backstage token of a user can still call actions and other backend APIs directly.
:::

## Authentication Configuration

By default, the Backstage backend requires authentication for all requests.

### External Access with Static Tokens

:::warning
This is meant to be a temporary workaround until device authentication is completed.
:::

:::warning
The `permission` & `permissionAttribute` restrictions as detailed in the [Service to Service Auth](../auth/service-to-service-auth.md#access-restrictions) documentation cannot be used on a static token to provide granular access (e.g. `my-plugin.add-item` ) to plugins via MCP Tools. You can use `accessRestrictions`, to restrict actions to individual plugins.
:::

Configure external access with static tokens in your app configuration:

```yaml title="app-config.yaml"
backend:
  auth:
    externalAccess:
      - type: static
        options:
          token: ${MCP_TOKEN}
          subject: mcp-clients
        accessRestrictions:
          - plugin: mcp-actions
          - plugin: catalog
```

Generate a secure token:

```bash
node -p 'require("crypto").randomBytes(24).toString("base64")'
```

Set the `MCP_TOKEN` environment variable and configure your MCP client to send:

```http
Authorization: Bearer <token>
```

For more details about external access tokens and service-to-service authentication, see the
[Service-to-Service Auth documentation](../auth/service-to-service-auth.md).

### OAuth authentication

The MCP Actions Backend supports [Client ID Metadata Documents (CIMD)](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization#client-id-metadata-documents) based on the MCP specification.

CIMD has the following requirements:

- You must be using the [New Frontend System](../frontend-system/architecture/00-index.md).
- The `@backstage/plugin-auth-backend` plugin must be configured.
- The new `@backstage/plugin-auth` frontend plugin must be configured.

Follow these steps to install and configure the new `@backstage/plugin-auth` frontend plugin:

1. Install the `@backstage/plugin-auth` frontend plugin:

   ```bash
   yarn --cwd packages/app add @backstage/plugin-auth
   ```

2. If you use [feature discovery](../frontend-system/architecture/10-app.md#feature-discovery) the plugin will be added automatically, if you prefer explicit registration, register the plugin as a feature like this:

   ```tsx title="packages/app/src/App.tsx"
   import authPlugin from '@backstage/plugin-auth';

   const app = createApp({
     features: [
       // ...other features
       authPlugin,
     ],
   });
   ```

#### Client ID Metadata Documents

[Client ID Metadata Documents (CIMD)](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization#client-id-metadata-documents) is the recommended OAuth authentication method for MCP servers. The [MCP specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) designates CIMD as the primary client registration approach, using SHOULD-level normative language.

Using CIMD means you do not need to manually configure a token in your MCP client settings. Instead, a client can request a token on your behalf. When adding the MCP server to an MCP client like Cursor or Claude, a popup requiring your approval will open in your Backstage instance (powered by the `auth` plugin).

Enable CIMD in the `auth-backend` plugin using the `auth.clientIdMetadataDocuments.enabled` flag in config:

```yaml title="app-config.yaml"
auth:
  clientIdMetadataDocuments:
    enabled: true
    # Optional: override which client_id URLs are allowed.
    # Defaults to Claude, VS Code, ChatGPT Codex, Cursor, and the built-in
    # Backstage CLI.
    # Note: setting this replaces the Claude, VS Code, ChatGPT Codex, and
    # Cursor defaults entirely. The built-in CLI client is always allowed,
    # since this backend serves its metadata document itself.
    # allowedClientIdPatterns:
    #   - 'https://claude.ai/*'
    #   - 'https://vscode.dev/*'
    #   - 'https://chatgpt.com/oauth/codex/*/client.json'
    #   - 'https://cursor.com/oauth/mcp-client.json'
    #   - 'https://my-custom-client.example.com/*'
    # Optional: override which redirect URIs are allowed.
    # Defaults to loopback addresses (localhost, 127.0.0.1, [::1]).
    # allowedRedirectUriPatterns:
    #   - 'http://localhost:*/*'
    #   - 'http://127.0.0.1:*/*'
    #   - 'http://[::1]:*/*'
```

#### Pre-registered clients

Some MCP clients and integration platforms support neither CIMD nor Dynamic Client Registration, and instead only offer a manual OAuth setup with a fixed client ID, client secret, and the authorization and token URLs. You can register these clients statically in config:

```yaml title="app-config.yaml"
auth:
  staticClients:
    - clientId: my-integration
      clientName: My Integration
      # Optional. Clients with a secret must also authenticate at the token endpoint.
      clientSecret: ${MY_INTEGRATION_CLIENT_SECRET}
      # Redirect URIs must match exactly, wildcards are not supported.
      redirectUris:
        - https://integration.example.com/oauth/callback
```

The client ID must be unique and must not be a URL. When configuring the client, use `<backend-url>/api/auth/v1/authorize` as the authorization URL and `<backend-url>/api/auth/v1/token` as the token URL. Prefer CIMD for clients that support it, and use pre-registered clients for those that don't.

All static clients must use PKCE, including clients with a secret. Configure the client to send a fresh PKCE challenge with each authorization request and the matching verifier when exchanging the code. The `S256` challenge method is required for all clients, including CIMD clients. The `plain` method is not supported.

Static clients use the same scopes as CIMD clients: `openid`, and `offline_access` when refresh tokens are enabled.

When a code exchange includes the `openid` scope, the client receives an ID token with its client ID as the audience and the nonce from the authorization request, if supplied. Use the access token to call Backstage APIs. Backstage reserves the client ID `backstage`.

Removing a client from `auth.staticClients` and restarting the backend prevents its outstanding authorization codes and refresh tokens from being exchanged. Clients using HTTP Basic authentication must form-encode the client ID and secret before constructing the Basic credentials.

Confidential clients must authenticate for both code exchange and refresh token requests. Missing or incorrect credentials return HTTP 401 with `invalid_client`. Public clients can identify themselves using HTTP Basic with an empty secret. This does not authenticate a confidential client.

#### Migrating from Dynamic Client Registration

Backstage previously supported experimental Dynamic Client Registration (DCR).
This support has been removed in favor of [Client ID Metadata Documents](#client-id-metadata-documents).
Remove `auth.experimentalDynamicClientRegistration` from your configuration and
enable CIMD instead, or configure [pre-registered clients](#pre-registered-clients).
CIMD clients use a metadata document URL as their client ID. Previously registered
client IDs and secrets no longer work unless explicitly configured as static clients.

The database migration deletes registered clients and their authorization and
offline sessions. Existing DCR authorization codes and refresh tokens stop working;
users must sign in again through a CIMD or pre-registered client. User tokens that have already been
issued remain valid until they expire.

## Configuring MCP Clients

The MCP server uses the **Streamable HTTP** protocol. It supports the MCP protocol versions `2024-10-07`, `2024-11-05`, `2025-03-26`, `2025-06-18`, `2025-11-25` and `2026-07-28`.

### Endpoints

The default endpoint is `http://localhost:7007/api/mcp-actions/v1`.

```json
{
  "mcpServers": {
    "backstage-actions": {
      "url": "http://localhost:7007/api/mcp-actions/v1",
      "headers": {
        "Authorization": "Bearer ${MCP_TOKEN}"
      }
    }
  }
}
```

The `${MCP_TOKEN}` environment variable would be an [external access static token](#external-access-with-static-tokens).

### Multiple Servers

When `mcpActions.servers` is configured, each server key becomes part of the URL. For example, with servers named `catalog` and `scaffolder`:

- `http://localhost:7007/api/mcp-actions/v1/catalog`
- `http://localhost:7007/api/mcp-actions/v1/scaffolder`

```json
{
  "mcpServers": {
    "backstage-catalog": {
      "url": "http://localhost:7007/api/mcp-actions/v1/catalog",
      "headers": {
        "Authorization": "Bearer ${MCP_TOKEN}"
      }
    },
    "backstage-scaffolder": {
      "url": "http://localhost:7007/api/mcp-actions/v1/scaffolder",
      "headers": {
        "Authorization": "Bearer ${MCP_TOKEN}"
      }
    }
  }
}
```

## Metrics

The MCP Actions Backend emits metrics for the following operations:

- `mcp.server.operation.duration`: The duration taken to process an individual MCP operation
- `mcp.server.session.duration`: The duration of the MCP session from the perspective of the server

See the [OpenTelemetry tutorial](../tutorials/setup-opentelemetry.md) to learn how to make these metrics available.

## Tracing

The MCP Actions Backend emits a trace span for each `tools/call` invocation via the [Tracing Service](../backend-system/core-services/tracing.md), following the [OpenTelemetry server-side MCP semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/mcp/#server). Each span uses the name `tools/call <toolname>`, server kind, and includes the standard MCP attributes (`mcp.method.name`, `gen_ai.tool.name`, `gen_ai.operation.name`). Known Backstage errors (such as `InputError` or `NotFoundError`) are caught and returned as `isError: true` tool responses — the span is marked with `error.type=tool_error` in that case. Unhandled exceptions are recorded automatically by the Tracing Service and the span status is set to `ERROR`.

In addition to those attributes, the Tracing Service automatically attaches the authenticated principal's type as `backstage.principal.type` (one of `user`, `service`, or `none`). Each `tools/call` span is also attributed to the plugin that owns the invoked action via `backstage.plugin.id` (e.g. `catalog`, `scaffolder`) — overriding the default `mcp-actions` value so tracing backends can filter activity by the source plugin rather than by the MCP transport.

### Baggage propagation

The MCP Actions routers propagate OpenTelemetry context from the incoming HTTP request headers so that trace parent and baggage survive through the MCP transport layer. The following low-cardinality identifier entries from the OpenTelemetry [`gen_ai.*` attribute registry](https://opentelemetry.io/docs/specs/semconv/registry/attributes/gen-ai/), when set by the MCP client in baggage, are automatically forwarded as attributes on the `tools/call` span:

- `gen_ai.agent.id`
- `gen_ai.agent.name`
- `gen_ai.conversation.id`
- `gen_ai.provider.name`
- `gen_ai.request.model`

This enables tracing backends to correlate MCP tool invocations back to the originating agent, conversation, or model without additional configuration. Other `gen_ai.*` baggage entries are intentionally not forwarded — baggage may be set by arbitrary upstream callers, and a broad prefix filter would let clients smuggle high-cardinality or payload-shaped keys (e.g. `gen_ai.tool.call.result`, `gen_ai.prompt`) onto the span and bypass the [tool payload capture flag](#capturing-tool-arguments-and-results).

### Capturing the authenticated end user

The Tracing Service can additionally include the authenticated principal's identity as `enduser.id` (the user entity ref for a user principal, the service subject for a service principal). This is gated behind a backend-wide configuration flag and is **disabled by default**:

```yaml title="app-config.yaml"
backend:
  tracing:
    capture:
      endUser: true # defaults to false
```

This flag is honored by every plugin that creates spans through the [Tracing Service](../backend-system/core-services/tracing.md), not just MCP Actions.

### Capturing tool arguments and results

When `mcpActions.tracing.capture.toolPayload` is enabled, the tool's input arguments and output result are recorded on the span as `gen_ai.tool.call.arguments` and `gen_ai.tool.call.result`.

```yaml title="app-config.yaml"
mcpActions:
  tracing:
    capture:
      toolPayload: true # defaults to false
```

:::warning
These attributes are marked Opt-In by the OpenTelemetry GenAI semantic conventions because they may contain sensitive information — entity payloads, scaffolder inputs, free-form text, and so on. Only enable this flag if your tracing backend's data handling is appropriate for the kinds of payloads your MCP tools accept and produce.
:::

See the [OpenTelemetry tutorial](../tutorials/setup-opentelemetry.md) to learn how to make these spans available.

## Troubleshooting

### `invalid_client` error during OAuth authentication

If your MCP client shows an `invalid_client` error when authenticating, check the following:

1. **Configuration placement**: The `auth.clientIdMetadataDocuments` (or `auth.experimentalDynamicClientRegistration`) configuration must be under the top-level `auth:` key, not under `backend.auth:`.

   ```yaml title="app-config.yaml"
   # Correct
   auth:
     clientIdMetadataDocuments:
       enabled: true

   # Incorrect — this will not work
   backend:
     auth:
       clientIdMetadataDocuments:
         enabled: true
   ```

2. **Cached credentials in VS Code**: VS Code can cache stale OAuth client IDs from previous attempts. Open the VS Code command palette and run `Authentication: Remove Dynamic Authentication Providers`, then select the Backstage entry (for example, `localhost:7007`) to clear it. Restart the MCP server and try again.

3. **Redirect URI patterns**: If you are on a recent Backstage version, you may need to configure `allowedRedirectUriPatterns` explicitly. For VS Code, include patterns for `vscode.dev` and loopback addresses:

   ```yaml title="app-config.yaml"
   auth:
     clientIdMetadataDocuments:
       enabled: true
       allowedRedirectUriPatterns:
         - 'https://vscode.dev/*'
         - 'https://insiders.vscode.dev/*'
         - 'http://localhost:*/*'
         - 'http://127.0.0.1:*/*'
         - 'http://[::1]:*/*'
   ```

4. **New Frontend System requirement**: OAuth authentication requires the [new frontend system](../frontend-system/architecture/00-index.md). If you are using the old frontend system, [migrate to the new frontend system](../frontend-system/architecture/00-index.md) to use OAuth authentication. If migration is not possible, use [static tokens](#external-access-with-static-tokens) as a fallback.
