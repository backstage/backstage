---
'@backstage/cli-common': patch
---

Added `getPackagesChecked` and `getPackagesSyncChecked`, which work like the `getPackages` and `getPackagesSync` functions from `@manypkg/get-packages`, but fail with a clear error when the monorepo tool cannot be detected. Without a lockfile next to a workspace root `package.json` (for example in a Docker build stage that copies the workspace without it), the package manager tool cannot be determined and the monorepo appears to contain only a single package. Calls that use these functions now throw instead of silently seeing too few packages.
