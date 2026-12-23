---
'@backstage/plugin-app-backend': patch
'@backstage/backend-dynamic-feature-service': patch
---

The app package that the app backend serves, and that the frontend config schemas of dynamic plugins are read from, is now also found under the global virtual store of pnpm, when the root `package.json` depends on the app package. An app package that was found before is found the same way.
