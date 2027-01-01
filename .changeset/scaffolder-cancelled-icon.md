---
'@backstage/plugin-scaffolder-react': patch
---

Show a dedicated cancellation icon for cancelled task steps so they are distinguishable from steps that have not started or were skipped.

The icon appears only when a step has the `cancelled` status. With the default runner, this depends on the [completion fallback in #36471](https://github.com/backstage/backstage/pull/36471), which marks a running step as `cancelled` if a cancelled task completes without a final status for that step.
