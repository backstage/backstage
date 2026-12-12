> For the complete documentation index, see [llms.txt](/llms.txt)

# Gitea connections

> Configure and consume Gitea connections

The `gitea` connection type represents a Gitea host. It has
[multiton cardinality](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#cardinality) and uses the `host`
[lookup strategy](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-strategies).

## Configure Gitea

```yaml title="app-config.yaml"
connections:
  - type: gitea
    baseUrl: https://gitea.example.com
    auth:
      - method: basic
        username: ${GITEA_USERNAME}
        password: ${GITEA_PASSWORD}
```

## Connection fields

| Field     | Type     | Required | Description                     |
| --------- | -------- | -------- | ------------------------------- |
| `baseUrl` | `string` | Yes      | Base URL of the Gitea instance. |

## Authentication methods

| Method  | Field      | Type     | Required | Description                            |
| ------- | ---------- | -------- | -------- | -------------------------------------- |
| `none`  | None       | —        | —        | Does not accept authentication fields. |
| `basic` | `username` | `string` | Yes      | Gitea username.                        |
| `basic` | `password` | `string` | Yes      | Gitea password.                        |

Use `none` explicitly when the target permits unauthenticated access.

## Lookup and selection

The consumer supplies a [lookup query](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-queries) containing
a Gitea URL. The service selects the connection whose `baseUrl` host matches the
parsed URL host exactly.

When more than one authentication entry is visible to the calling plugin, the
first visible entry is selected. Use
[plugin scoping](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#plugin-scoping) to supply different credentials
to a specific plugin; otherwise, configuration order determines which entry is
selected.

## Consume a Gitea connection

```ts
const connection = await connections.find({
  type: 'gitea',
  query: { url: 'https://gitea.example.com/acme/example' },
  authMethods: ['basic', 'none'],
});

connection.baseUrl; // string

if (connection.auth.method === 'basic') {
  connection.auth.username; // string
  connection.auth.password; // string
}
```

Return to the [built-in connection type index](https://backstage.io/docs/backend-system/core-services/connections/built-in-connection-types.md).
