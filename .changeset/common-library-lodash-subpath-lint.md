---
'@backstage/cli-module-eslint': patch
---

Common libraries now get a lint error for `lodash/*` imports without a file extension, since they break ESM consumers.
