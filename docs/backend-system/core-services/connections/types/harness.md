> For the complete documentation index, see [llms.txt](/llms.txt)

# Harness connections

> Configure and consume Harness connections

The `harness` connection type represents a Harness host. It has
[multiton cardinality](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#cardinality) and uses the `host`
[lookup strategy](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-strategies).

## Configure Harness

```yaml title="app-config.yaml"
connections:
  - type: harness
    baseUrl: https://app.harness.io/
    auth:
      - method: token
        token: ${HARNESS_TOKEN}
        apiKey: ${HARNESS_API_KEY}
```

## Connection fields

| Field     | Type     | Required | Description                                                    |
| --------- | -------- | -------- | -------------------------------------------------------------- |
| `baseUrl` | `string` | Yes      | HTTP(S) base URL of the instance. Its host is used for lookup. |

## Authentication methods

Harness requires authentication and does not support the `none` method.

| Method  | Field    | Type     | Required | Description                   |
| ------- | -------- | -------- | -------- | ----------------------------- |
| `token` | `token`  | `string` | Yes      | Harness authentication token. |
| `token` | `apiKey` | `string` | No       | Additional Harness API key.   |

The optional `apiKey` is returned alongside the token for consumers that need
both values.

## Lookup and selection

The consumer supplies a [lookup query](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-queries) containing
a Harness URL. The service selects the connection whose `baseUrl` host matches the
parsed URL host exactly.

When more than one token entry is visible to the calling plugin, the first
visible entry is selected. Use
[plugin scoping](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#plugin-scoping) to supply different credentials
to a specific plugin; otherwise, configuration order determines which entry is
selected.

## Consume a Harness connection

```ts
const connection = await connections.find({
  type: 'harness',
  query: { url: 'https://app.harness.io/ng/account/example' },
  authMethods: ['token'],
});

connection.baseUrl; // string
connection.auth.method; // 'token'
connection.auth.token; // string
connection.auth.apiKey; // string | undefined
```

Return to the [built-in connection type index](https://backstage.io/docs/backend-system/core-services/connections/built-in-connection-types.md).
