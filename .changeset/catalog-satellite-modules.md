---
'@backstage/plugin-api-docs': patch
'@backstage/plugin-catalog-graph': patch
---

Export `catalogModuleApiDocs` and `catalogModuleCatalogGraph` as frontend modules of the `catalog` plugin in the new frontend system (`alpha.tsx`) to couple their lifecycle to the Software Catalog. Deprecate the standalone frontend plugin exports.
