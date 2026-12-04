## Connections

Shared connection types and schemas for Backstage, providing a common foundation
for integrations and plugins that connect to external services.
More details can be found in [BEP-14](https://github.com/backstage/backstage/pull/33921).

Connection types always provide a `match(connections, query)` function that selects
one of the configured connections available to the requesting plugin, or returns
`undefined` when none match. The service filters connections by type and plugin
scope before calling the matcher.

The internal `createConnectionType` helper accepts an optional `match` override.
Without an override, URL queries match the host of the connection's `baseUrl`,
falling back to `host` for existing configurations. Queries without a URL select
the first connection, preserving singleton AWS lookup behavior. A custom matcher
can support services whose web and API URLs use different hosts. Auth selection
continues separately through `matchAuth` after a connection has been selected.
