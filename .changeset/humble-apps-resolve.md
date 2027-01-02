---
'@backstage/plugin-app-backend': patch
'@backstage/backend-dynamic-feature-service': patch
---

The app package that the app backend serves, and that the frontend config schemas of dynamic plugins are read from, is now also found when the package manager doesn't hoist it, or installs dependencies outside of the project, as with the global virtual store of pnpm. An app package that was found before is found the same way.
