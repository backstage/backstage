---
'@backstage/cli-common': patch
---

`targetPaths` now has two roots, as groundwork for pnpm support. `workspaceRootDir` is the root of the package manager workspace, and `installationRootDir` is the root of the Backstage installation, which in a pnpm workspace is the nearest directory with a `backstage.json` file. In a Yarn workspace both are the workspace root. `backstageJsonPath` is the `backstage.json` file in the installation root, and `resolveWorkspaceRoot` and `resolveInstallationRoot` resolve paths relative to each root.

`rootDir` and `resolveRoot` are deprecated. They keep returning the workspace root, so switch to whichever of the two roots you need. `overrideTargetPaths` accepts `workspaceRootDir`, `installationRootDir`, and `backstageJsonPath` options.
