---
id: gitea
title: Gitea connections
description: Configure and consume Gitea connections
---

The `gitea` connection type represents a Gitea host. It has
[multiton cardinality](../01-concepts.md#cardinality) and uses the `baseUrl`
[lookup strategy](../01-concepts.md#lookup-strategies).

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

The consumer supplies a [lookup query](../01-concepts.md#lookup-queries) containing
a Gitea URL. The service uses [base URL matching](../01-concepts.md#lookup-strategies) to select the connection.

When more than one authentication entry is visible to the calling plugin, the
first visible entry is selected. Use
[plugin scoping](../01-concepts.md#plugin-scoping) to supply different credentials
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

Return to the [built-in connection type index](../04-built-in-connection-types.md).
