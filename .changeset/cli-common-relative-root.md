---
'@backstage/cli-common': minor
---

Adds a `relativeRoot` member to `targetPaths` that converts an absolute directory path to the form CLIs use for repository-relative arguments: relative to the repo root, with forward slashes on every platform. The member is required, so implementations of the `targetPaths` shape outside this package need to provide it — the test utilities of `@backstage/cli-common` can build it with the new internal helper.
