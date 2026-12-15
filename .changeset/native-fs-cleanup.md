---
'@backstage/cli': patch
'@backstage/cli-module-eslint': patch
'@backstage/cli-module-github': patch
'@backstage/e2e-test-utils': patch
'@backstage/plugin-catalog-backend-module-gerrit': patch
'@backstage/plugin-devtools-backend': patch
'@backstage/plugin-kubernetes-backend': patch
---

Replaced the direct dependency on `fs-extra` with built-in Node.js file system APIs.
