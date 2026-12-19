---
'@backstage/cli-common': patch
---

`targetPaths` now has two roots, as groundwork for pnpm support. `workspaceRootDir` is the root of the package manager workspace, and `installationRootDir` is the root of the Backstage installation, which in a pnpm workspace is the nearest directory with a `backstage.json` file, up to and including the workspace root, or else the workspace root. In a Yarn workspace both are the workspace root. `backstageJsonPath` is the `backstage.json` file in the installation root, and `resolveWorkspaceRoot` and `resolveInstallationRoot` resolve paths relative to each root.

The workspace root is now also found through a `pnpm-workspace.yaml` file with a `packages` field. Below such a file, a `workspaces` field in a directory that is not a Yarn project no longer starts a workspace of its own.

`rootDir` and `resolveRoot` are deprecated. They keep returning the workspace root, as does the deprecated `findPaths`, so switch to whichever of the two roots you need. `overrideTargetPaths` accepts `workspaceRootDir`, `installationRootDir`, and `backstageJsonPath` options.
