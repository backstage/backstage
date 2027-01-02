---
'@backstage/plugin-catalog-backend': patch
---

Corrected the `query-catalog-entities` action description for `orderFields`: multi-field sorting is not currently supported by the catalog, so only the first field is used when an array is given. This aligns the action description with the existing backend warning and the OpenAPI documentation for `entities/by-query`.
