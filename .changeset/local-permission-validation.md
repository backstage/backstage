---
'@backstage/plugin-permission-node': patch
---

Kept the check for asynchronous permission rule validators local to the permission package. Rules still require synchronous validation.
