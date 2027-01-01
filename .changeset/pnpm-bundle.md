---
'@backstage/cli-module-build': patch
---

`package bundle` now supports pnpm projects. The bundle is installed offline with the dependency versions from the project's lockfile, so install the project before bundling. See the [`package bundle` documentation](https://backstage.io/docs/tooling/cli/module-build#package-bundle) for the pnpm settings that are carried into the bundle.
