---
'@backstage/cli-common': patch
---

Added an alpha entry point, `@backstage/cli-common/alpha`, that exports `detectProjectPackageManager` and `detectProjectWorkspace`. They decide the package manager of a project, and the kind of workspace that a directory is the root of, from its `package.json` file, lockfiles, and `pnpm-workspace.yaml` file in the same way as the lookup of the workspace root in `targetPaths`.
