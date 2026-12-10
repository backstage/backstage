---
'@backstage/cli-common': patch
---

Added an alpha entry point, `@backstage/cli-common/alpha`, that exports `detectProjectPackageManager`. It decides the package manager of a project from its `package.json` file and lockfiles in the same way as the lookup of the workspace root in `targetPaths`.
