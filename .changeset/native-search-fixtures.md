---
'@backstage/plugin-search-backend-module-pg': patch
'@backstage/plugin-search-backend-node': patch
---

Removed the runtime dependency on `lodash`, which was only used in tests.
