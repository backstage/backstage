---
'@backstage/plugin-app-node': patch
---

Added `resolveAppPackagePath`, which resolves a path in the app package that the backend serves. If the regular lookup with `resolvePackagePath` can't find the app package, it's looked up in the root `node_modules` directory. This finds the app package when the backend's dependencies are installed outside of the project, as with the global virtual store of pnpm, and the root `package.json` depends on the app package.
