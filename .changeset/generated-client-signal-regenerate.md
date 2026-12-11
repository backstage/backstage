---
'@backstage/catalog-client': patch
'@backstage/plugin-events-node': patch
'@backstage/frontend-dynamic-feature-loader': patch
'@backstage/plugin-scaffolder-common': patch
---

The generated OpenAPI request methods now accept an optional `AbortSignal` in their request options.
