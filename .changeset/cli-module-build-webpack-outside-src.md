---
'@backstage/cli-module-build': patch
---

The legacy webpack build, enabled with `LEGACY_WEBPACK_BUILD`, no longer rejects imports of files outside the package's `src` directory, such as a plugin manifest loaded with `import('../catalog-info.yaml')`. This matches the default Rspack build.
