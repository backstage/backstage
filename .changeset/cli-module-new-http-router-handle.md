---
'@backstage/cli-module-new': patch
---

New backend plugins created from the `backend-plugin` template now register their router with `httpRouter.handle` through `@backstage/backend-adapter-express-v4`, instead of the deprecated `httpRouter.use` method.
