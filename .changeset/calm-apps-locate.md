---
'@backstage/plugin-app-node': patch
---

Added `resolveAppPackagePath`, which resolves a path in the app package that the backend serves. If the regular lookup with `resolvePackagePath` can't find the app package, it's resolved from the backend package, which depends on it. This finds the app package when the package manager doesn't hoist it, or installs dependencies outside of the project, as with the global virtual store of pnpm.
