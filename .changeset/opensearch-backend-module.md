---
'@backstage/plugin-search-backend-module-opensearch': minor
---

New backend module that adds OpenSearch as a search engine with its own `search.opensearch` configuration. It supports self-hosted clusters and Amazon OpenSearch Service through a SigV4 provider, and exposes extension points for custom authentication and custom query translation.

When migrating an existing OpenSearch setup from `@backstage/plugin-search-backend-module-elasticsearch`, note that this module fixes several bugs that also exist in the Elasticsearch module's OpenSearch path, so search behavior can change: `false` and `0` filter values are preserved instead of dropped, searches that combine a term with filters require a term match, custom `batchKeyField` values are applied as document IDs correctly, indexing fails instead of swapping the search alias to an incomplete index when bulk documents fail, and the AWS service is inferred from Serverless node URLs so the unsupported completion refresh is skipped. See the migration section of the search engines documentation for details.
