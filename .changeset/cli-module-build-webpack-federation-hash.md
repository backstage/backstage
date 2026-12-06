---
'@backstage/cli-module-build': patch
---

Fixed module federation remote builds with the legacy webpack build, enabled with `LEGACY_WEBPACK_BUILD`, which failed with `Path variable [contenthash:12] not implemented in this context`.
