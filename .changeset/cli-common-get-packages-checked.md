---
'@backstage/cli-common': patch
---

Added `assertMonorepoDetected`, a check for the result of `getPackages` and `getPackagesSync` from `@manypkg/get-packages` that fails with a clear error when the monorepo tool cannot be detected — for example when a workspace was copied without its lockfile, so the root package.json declares workspaces but no tool matches. The error message names the workspace root to fix. Long-running services can pass an `onUndetected` callback to be notified instead of throwing.

Also added `getWorkspacePackageNames`, which discovers the root and workspace package names directly from the `workspaces` field (or `pnpm-workspace.yaml`), without requiring a lockfile. Tools serving long-running config can use this to load a complete config schema instead of failing or silently missing workspace packages. Rush workspaces are not supported without a lockfile and fail with a clear error.
