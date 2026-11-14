---
'@backstage/cli-common': patch
---

`targetPaths` now has two roots. `workspaceRootDir` is the root of the package manager workspace, and `installationRootDir` is the root of the Backstage installation. `targetPaths` finds the root of a pnpm workspace through its `pnpm-workspace.yaml` file, and inside a pnpm workspace the nearest directory with a `backstage.json` file is the root of a Backstage installation. In a Yarn workspace both roots are the workspace root, and a Yarn project inside a pnpm workspace is a workspace of its own. `backstageJsonPath` is the `backstage.json` file in the installation root, and `resolveWorkspaceRoot` and `resolveInstallationRoot` resolve paths relative to each root.

`rootDir` and `resolveRoot` are deprecated. They keep returning the workspace root, so switch to whichever of the two roots you need. `overrideTargetPaths` accepts `workspaceRootDir`, `installationRootDir`, and `backstageJsonPath` options.
