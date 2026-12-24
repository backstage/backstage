---
'@backstage/plugin-search-backend-module-elasticsearch': patch
---

Deprecated the `opensearch` and `aws` providers, including the OpenSearch-specific client option types. They keep working and log a single migration warning, and the affected configuration options and API types are now marked as deprecated, pointing to the new `@backstage/plugin-search-backend-module-opensearch` package and the `search.opensearch` configuration. Elasticsearch-only configurations are unaffected.
