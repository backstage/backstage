---
'@backstage/app-defaults': patch
'@backstage/core-app-api': patch
---

Deprecated the old frontend system. Apps using it now log a warning once during development. Use `createApp` from `@backstage/frontend-defaults` for new apps. Existing apps can migrate incrementally using the [app migration guide](https://backstage.io/docs/frontend-system/building-apps/migrating).
