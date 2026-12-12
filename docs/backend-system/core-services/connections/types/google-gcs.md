> For the complete documentation index, see [llms.txt](/llms.txt)

# Google Cloud Storage connections

> Configure and consume Google Cloud Storage connections

The `google-gcs` connection type represents a Google Cloud Storage host. It has
[multiton cardinality](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#cardinality) and uses the `host`
[lookup strategy](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-strategies).

## Configure Google Cloud Storage

```yaml title="app-config.yaml"
connections:
  - type: google-gcs
    baseUrl: https://storage.googleapis.com/
    auth:
      - method: serviceAccount
        clientEmail: ${GCS_CLIENT_EMAIL}
        privateKey: ${GCS_PRIVATE_KEY}
```

## Connection fields

| Field     | Type     | Required | Description                                                    |
| --------- | -------- | -------- | -------------------------------------------------------------- |
| `baseUrl` | `string` | Yes      | HTTP(S) base URL of the instance. Its host is used for lookup. |

## Authentication methods

| Method           | Field         | Type     | Required | Description                            |
| ---------------- | ------------- | -------- | -------- | -------------------------------------- |
| `none`           | None          | —        | —        | Does not accept authentication fields. |
| `serviceAccount` | `clientEmail` | `string` | Yes      | Google service-account client email.   |
| `serviceAccount` | `privateKey`  | `string` | Yes      | Google service-account private key.    |

The service returns static service-account configuration. A Google Cloud
credential provider is responsible for constructing or refreshing usable
credentials.

Use `none` explicitly for publicly readable objects.

## Lookup and selection

The consumer supplies a [lookup query](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-queries) containing
a Google Cloud Storage URL. The service selects the connection whose `baseUrl` host
matches the parsed URL host exactly.

When more than one authentication entry is visible to the calling plugin, the
first visible entry is selected. Use
[plugin scoping](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#plugin-scoping) to supply different credentials
to a specific plugin; otherwise, configuration order determines which entry is
selected.

## Consume a Google Cloud Storage connection

```ts
const connection = await connections.find({
  type: 'google-gcs',
  query: { url: 'https://storage.googleapis.com/acme/catalog-info.yaml' },
  authMethods: ['serviceAccount', 'none'],
});

if (connection.auth.method === 'serviceAccount') {
  connection.auth.clientEmail; // string
  connection.auth.privateKey; // string
}
```

Return to the [built-in connection type index](https://backstage.io/docs/backend-system/core-services/connections/built-in-connection-types.md).
