---
id: opensearch
title: OpenSearch Search Engine
description: Connecting Backstage Search to OpenSearch
---

The dedicated OpenSearch module connects Backstage to self-hosted OpenSearch
clusters and Amazon OpenSearch Service. It uses the
`@opensearch-project/opensearch` client and reads its configuration from
`search.opensearch`, independently of the Elasticsearch module.

### Supported versions

| Search Engine | Supported Versions |
| ------------- | ------------------ |
| OpenSearch    | 2.x, 3.x           |

:::note
OpenSearch 1.x is not supported.
:::

### Setup

Add the module to your backend:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend-module-opensearch
```

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// Other plugins...

// search plugin
backend.add(import('@backstage/plugin-search-backend'));

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend-module-opensearch'));
/* highlight-add-end */

backend.start();
```

The available options are documented in the
[configuration schema definition file.](https://github.com/backstage/backstage/blob/master/plugins/search-backend-module-opensearch/config.d.ts)

### Basic configuration

For a self-hosted cluster, set the node URL and authentication. You can use the
`default` provider by omitting `provider` or setting it explicitly.

```yaml
search:
  opensearch:
    node: http://localhost:9200
    auth:
      username: opensearch
      password: changeme
```

### Amazon OpenSearch Service

The `aws` provider signs requests using AWS Signature Version 4 (SigV4). It
uses the default Amazon Web Services credential chain, so you do not need to
store credentials in `app-config.yaml`. It requires an HTTPS node URL to
protect signed requests and search data in transit.

```yaml
search:
  opensearch:
    provider: aws
    node: https://search-backstage-abc123.eu-west-1.es.amazonaws.com
```

For Amazon OpenSearch Serverless, set `service: aoss`. You only need to set
`region` when it cannot be derived from the node URL. When `service` is
omitted, the provider infers it from the node URL, so Serverless endpoints are
signed correctly without extra configuration.

```yaml
search:
  opensearch:
    provider: aws
    node: https://backstage.eu-west-1.aoss.amazonaws.com
    service: aoss
```

Custom authentication providers are not used by the `aws` provider because it
signs every request itself.

### Providers

The module ships with the `default` and `aws` providers. Set
`search.opensearch.provider` to select one. The value `opensearch` is accepted
as an alias for `default` to make migration from the Elasticsearch module
easier.

### Custom authentication

For tokens that rotate, `opensearchAuthExtensionPoint` supplies headers before
each request and takes precedence over static `auth` configuration:

```ts title="packages/backend/src/modules/opensearchAuth.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { opensearchAuthExtensionPoint } from '@backstage/plugin-search-backend-module-opensearch';

export default createBackendModule({
  pluginId: 'search',
  moduleId: 'opensearch-custom-auth',
  register(env) {
    env.registerInit({
      deps: {
        opensearchAuth: opensearchAuthExtensionPoint,
      },
      async init({ opensearchAuth }) {
        opensearchAuth.setAuthProvider({
          async getAuthHeaders() {
            const token = await myTokenService.getToken();
            return { Authorization: `Bearer ${token}` };
          },
        });
      },
    });
  },
});
```

### Custom query translator

`opensearchTranslatorExtensionPoint` replaces the query translation used for
search requests, for example to change how filters or search terms are mapped
to the OpenSearch query DSL:

```ts title="packages/backend/src/modules/opensearchTranslator.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { opensearchTranslatorExtensionPoint } from '@backstage/plugin-search-backend-module-opensearch';

export default createBackendModule({
  pluginId: 'search',
  moduleId: 'opensearch-custom-translator',
  register(env) {
    env.registerInit({
      deps: {
        translator: opensearchTranslatorExtensionPoint,
      },
      async init({ translator }) {
        translator.setTranslator((query, options) => {
          // Return an OpenSearchConcreteQuery with the translated
          // openSearchQuery body, documentTypes and pageSize.
          return {
            openSearchQuery: { query: { match_all: {} } },
            pageSize: query.pageLimit || 25,
          };
        });
      },
    });
  },
});
```

### Indexing and query options

Batch size, batch key field, index prefix, highlighting and query fuzziness use
the same configuration keys as the Elasticsearch engine. Unlike the legacy
Elasticsearch engine, this module preserves `false` and `0` filter values and
uses falsy scalar `batchKeyField` values (other than empty strings) as document
IDs. When `batchKeyField` is set, its value must be a non-empty string, a finite
number (including zero and negatives) or a boolean. Other value types fail the
indexing run instead of being coerced into an ambiguous document ID.

```yaml
search:
  opensearch:
    node: http://localhost:9200
    batchSize: 100
    batchKeyField: document_id
    indexPrefix: custom-prefix-
    highlightOptions:
      fragmentSize: 1000
      numFragments: 1
      fragmentDelimiter: ' ... '
    queryOptions:
      fuzziness: AUTO
      prefixLength: 3
```

Each indexing run writes to a fresh index and moves the search alias to it.
The previous index is retained for one more run so that in-flight queries can
complete, and is deleted after the next successful run. Allow for two indices
per document type, and temporarily three while an indexing run is in progress.

### Migration from the Elasticsearch module

Existing OpenSearch configurations continue to work during the migration
period. When `search.elasticsearch.provider` is `opensearch` or `aws`, the
Elasticsearch module logs a single warning pointing to this module.

To migrate, install and register the OpenSearch module, then move the
OpenSearch configuration under `search.opensearch`:

```yaml title="Before"
search:
  elasticsearch:
    provider: opensearch
    node: http://localhost:9200
    auth:
      username: opensearch
      password: changeme
```

```yaml title="After"
search:
  opensearch:
    node: http://localhost:9200
    auth:
      username: opensearch
      password: changeme
```

The same mapping applies to the AWS provider:

| Elasticsearch module setting                | OpenSearch module setting                          |
| ------------------------------------------- | -------------------------------------------------- |
| `search.elasticsearch.provider: opensearch` | `search.opensearch.provider: default` (or omit it) |
| `search.elasticsearch.provider: aws`        | `search.opensearch.provider: aws`                  |
| Other `search.elasticsearch.*` options      | Same key under `search.opensearch`                 |

`clientOptions.ssl` is the exception: the OpenSearch module does not support
TLS client options yet, so `clientOptions.ssl.rejectUnauthorized` does not
carry over. If your cluster uses a private certificate authority or a
self-signed certificate, start the backend with `NODE_EXTRA_CA_CERTS` pointing
at your CA bundle so that certificate verification keeps working. If you
cannot do that, stay on the Elasticsearch module until TLS options are added
in a follow-up. Disabling certificate verification is not a supported
workaround.

Keep only the Elasticsearch module registered while using legacy
OpenSearch configuration. Once migrated, you can remove it if you no longer
need Elasticsearch. Registering both modules with configuration for both will
fail because the search backend accepts a single search engine.

#### Behavior differences

The OpenSearch module fixes several indexing and query bugs that also exist in
the Elasticsearch module's OpenSearch path, so search behavior can change when
you migrate:

- `false` and `0` filter values are preserved instead of being dropped, so
  filtered queries no longer return documents that should have been excluded.
- When a search term is combined with filters, at least one search clause must
  match instead of returning documents that match only the filters.
- Custom `batchKeyField` values are placed inside the bulk index metadata, so
  custom document IDs are applied correctly.
- An indexing run fails when any bulk document fails or is aborted, instead of
  swapping the search alias to an incomplete index.
- For Serverless endpoints, the AWS service is inferred from the node URL, so
  the completion refresh is skipped even when `service` is not configured.
