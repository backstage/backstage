---
'@backstage/cli-common': patch
---

Added `assertMonorepoDetected`, a check for the result of `getPackages` and `getPackagesSync` from `@manypkg/get-packages` that fails with a clear error when the monorepo tool cannot be detected. Without a lockfile next to a workspace root `package.json` (for example in a Docker build stage that copies the workspace without it), the package manager tool cannot be determined and the monorepo appears to contain only a single package. Commands that use this check now throw instead of silently seeing too few packages, and long-running services can pass an `onUndetected` callback to log a warning and keep going instead.
