---
'@backstage/cli-module-build': patch
---

The frontend dev server of the legacy webpack build, enabled with `LEGACY_WEBPACK_BUILD`, starts again. It failed on startup because the React Refresh plugin no longer accepts the overlay socket options it was given.
