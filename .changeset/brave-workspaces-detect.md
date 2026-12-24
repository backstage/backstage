---
'@backstage/cli-node': patch
---

`isMonoRepo` now also recognizes a workspace that declares its packages in `pnpm-workspace.yaml`, as groundwork for pnpm support. `PackageGraph.listTargetPackages` reads the packages of such a workspace from that file also when the root `package.json` has a `workspaces` field, lists only the packages inside a Backstage installation that is in a subdirectory of the workspace, and lists a directory that is not the root of a workspace as a single package. `detectPackageManager` now reads the `packageManager` and `devEngines.packageManager` fields of the root `package.json` before the lockfiles, like the lookup of the workspace root does. Yarn is still the only supported package manager, and is also used for a project that names another one.
