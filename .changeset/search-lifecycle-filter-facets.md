---
'@backstage/plugin-search': patch
'@backstage/create-app': patch
---

The default Search Lifecycle filter now loads options from catalog facets instead of hardcoding `experimental` and `production`, so only lifecycle values that exist in the catalog are offered.
