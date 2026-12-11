---
'@backstage/cli-node': patch
---

The `createCliModule` init callback now returns `void | Promise<void>` instead of only `Promise<void>`, so a CLI module that registers its commands synchronously no longer needs an async init callback.
