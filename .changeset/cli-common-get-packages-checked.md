---
'@backstage/cli-common': patch
---

Added `assertMonorepoDetected`, a check for the result of `getPackages` and `getPackagesSync` from `@manypkg/get-packages` that fails with a clear error when the monorepo tool cannot be detected — for example when a workspace was copied without its lockfile, so the root package.json declares workspaces but no tool matches. The error message names the workspace root to fix. Long-running services can pass an `onUndetected` callback to be notified instead of throwing.

Also added `getWorkspacePackageNames`, which discovers the root and workspace package names directly from the `workspaces` field, `pnpm-workspace.yaml`, or `rush.json` (comment-separated JSON tolerated), without requiring a lockfile. `pnpm-workspace.yaml` takes precedence over a stale `package.json` `workspaces` field, and Lerna repositories with no `workspaces` field are read from `lerna.json` (default `packages/*`). When called from a nested package directory, it resolves the enclosing workspace root, and it throws a clear error when a non-empty workspace configuration yields no discoverable named packages, or when a configuration or manifest file that exists cannot be read. Tools serving long-running config can use this to load a complete config schema instead of failing or silently missing workspace packages.
