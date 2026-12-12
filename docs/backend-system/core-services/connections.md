> For the complete documentation index, see [llms.txt](/llms.txt)

# Connections (experimental)

> Shared configuration and authentication for external services

A [_connection_](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#configured-connection) describes how
the Backstage backend reaches an external system and which authentication
material it can use. Connections give plugins one shared, validated source for
endpoint and credential configuration instead of requiring each plugin to
define and read its own configuration.

:::caution[Experimental]
The connections framework is experimental. Its configuration and APIs can
change during experimental development. The service reference is available
from `@backstage/backend-plugin-api/alpha`.
:::

## Why connections are useful

Many backend plugins communicate with the same external systems. Without a
shared connection, each plugin can require a separate host, base URL, token,
or application credential, even when those values identify the same service.
This creates duplicated configuration and makes credential changes harder to
apply consistently.

Connections provide:

- One configuration entry that multiple backend plugins can consume.
- Validation against a shared definition for each external system.
- Typed [lookup queries](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-queries) and return
  values for plugin authors.
- Selection between multiple hosts and
  [authentication methods](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#authentication-method).
- Plugin-level controls over which connections and credentials are visible.
- A static data layer that credential providers and API clients can build on.

Connections contain static configuration. They do not create API clients,
exchange application credentials for short-lived tokens, refresh credentials,
or test whether an external system is reachable. Returned authentication values
are static configuration or bootstrap material, not a guarantee of a currently
valid credential. A plugin or separate credential provider performs dynamic
operations after resolving a connection. See the connection service
[limitations](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#limitations).

## How the pieces fit together

The framework separates the shared definition from an adopter's configuration
and a plugin's use of that configuration:

| Part                                                                          | Purpose                                                                                       | Example                                                                                  |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [Connection type](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#connection-type)               | Defines the fields, authentication methods, and lookup behavior for one kind of system.       | The `github` type accepts a host and supports `none`, `token`, and `app` authentication. |
| [Configured connection](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#configured-connection)   | Supplies one external endpoint and its authentication entries in Backstage configuration.     | A GitHub Enterprise host with a token.                                                   |
| [Connection declaration](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#connection-declaration) | Records that a plugin or module intends to use a connection type.                             | The catalog backend declares that it uses `github`.                                      |
| [Connection service](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#connection-service)         | Selects a configured connection and one eligible authentication entry for the calling plugin. | A lookup for a repository URL returns the matching GitHub host and authentication value. |
| Consumer                                                                      | Uses the returned static fields to construct a client or pass them to a credential provider.  | A GitHub client uses the returned base URL and token.                                    |

At startup, the default service loads and validates configuration. When a
plugin calls `ConnectionsService.find`, the service applies the plugin's
declarations and visibility rules, selects a connection using the lookup
query, selects one authentication entry, and returns the result.

## Documentation map

Start with the guide that matches your task:

- [Connection concepts](https://backstage.io/docs/backend-system/core-services/connections/concepts.md) defines the model and
  explains lookup, authentication selection, plugin scoping, and the static
  credential lifecycle limitation.
- [Configure and manage connections](https://backstage.io/docs/backend-system/core-services/connections/configuring-connections.md)
  shows how to create, change, scope, and migrate connection configuration.
- [Consume connections](https://backstage.io/docs/backend-system/core-services/connections/consuming-connections.md) shows how a
  backend plugin declares, looks up, narrows, and handles connections.
- [Built-in connection types](https://backstage.io/docs/backend-system/core-services/connections/built-in-connection-types.md)
  links to the available types and their fields, authentication methods, and
  query shapes.
- [Create or modify a connection type](https://backstage.io/docs/backend-system/core-services/connections/creating-a-connection-type.md)
  covers the framework contribution path for adding and evolving canonical
  connection types.

If you configure a Backstage instance, begin with
[Configure and manage connections](https://backstage.io/docs/backend-system/core-services/connections/configuring-connections.md).
If you maintain a backend plugin, read
[Connection concepts](https://backstage.io/docs/backend-system/core-services/connections/concepts.md) followed by
[Consume connections](https://backstage.io/docs/backend-system/core-services/connections/consuming-connections.md).

## Migrating from legacy integrations

The connection service can read existing `integrations` and top-level `aws`
configuration at startup and convert it to connections automatically.
Adopters do not need to change their existing configuration immediately.

This conversion makes legacy configuration available to plugins that consume
the connections service. It does not migrate plugin code or make existing
integration APIs read `connections` configuration. Keep the legacy configuration
needed by plugins that have not adopted the connections service.

See [Migrate from legacy integrations](https://backstage.io/docs/backend-system/core-services/connections/configuring-connections.md#migrate-from-legacy-integrations)
for how automatic conversion works, precedence rules when legacy and explicit
entries coexist, and a step-by-step guide for moving one connection type at a
time.
