---
'@backstage/plugin-app': patch
'@backstage/frontend-test-utils': patch
---

Added `lodash` to the dependencies. Both packages include code from other packages in their build output, and that code imports `lodash`, which package managers that don't hoist dependencies, such as pnpm with `hoist: false`, could not resolve.
