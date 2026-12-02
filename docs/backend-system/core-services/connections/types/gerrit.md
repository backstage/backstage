---
id: gerrit
title: Gerrit connections
description: Configure and consume Gerrit connections
---

The `gerrit` connection type represents a Gerrit code review host and its
Gitiles endpoint. It has [multiton cardinality](../01-concepts.md#cardinality) and
uses the `baseUrl` [lookup strategy](../01-concepts.md#lookup-strategies).

## Configure Gerrit

```yaml title="app-config.yaml"
connections:
  - type: gerrit
    baseUrl: https://gerrit.example.com
    gitilesBaseUrl: https://gerrit.example.com/plugins/gitiles
    auth:
      - method: basic
        username: ${GERRIT_USERNAME}
        password: ${GERRIT_PASSWORD}
```

## Connection fields

| Field            | Type     | Required | Description                                           |
| ---------------- | -------- | -------- | ----------------------------------------------------- |
| `baseUrl`        | `string` | Yes      | Base URL of the Gerrit instance.                      |
| `gitilesBaseUrl` | `string` | Yes      | Base URL used to access repositories through Gitiles. |
| `cloneUrl`       | `string` | No       | Alternative base URL used to clone repositories.      |

## Authentication methods

| Method  | Field      | Type     | Required | Description                            |
| ------- | ---------- | -------- | -------- | -------------------------------------- |
| `none`  | None       | —        | —        | Does not accept authentication fields. |
| `basic` | `username` | `string` | Yes      | Gerrit username.                       |
| `basic` | `password` | `string` | Yes      | Gerrit password.                       |

Use `none` explicitly when Gerrit and Gitiles permit unauthenticated access.

## Lookup and selection

The consumer supplies a [lookup query](../01-concepts.md#lookup-queries) containing
a Gerrit URL. The service uses [base URL matching](../01-concepts.md#lookup-strategies) to select the connection.

When more than one authentication entry is visible to the calling plugin, the
first visible entry is selected. Use
[plugin scoping](../01-concepts.md#plugin-scoping) to supply different credentials
to a specific plugin; otherwise, configuration order determines which entry is
selected.

## Consume a Gerrit connection

```ts
const connection = await connections.find({
  type: 'gerrit',
  query: { url: 'https://gerrit.example.com/c/acme/example/+/123' },
  authMethods: ['basic', 'none'],
});

connection.baseUrl; // string
connection.gitilesBaseUrl; // string
connection.cloneUrl; // string | undefined
```

Return to the [built-in connection type index](../04-built-in-connection-types.md).
