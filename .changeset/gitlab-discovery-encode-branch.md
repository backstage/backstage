---
'@backstage/plugin-catalog-backend-module-gitlab': patch
---

Encode the branch name in the location targets of `GitlabDiscoveryEntityProvider`, so that a catalog file on a branch whose name contains a `/` (such as `release/2026`) is read instead of silently skipped.
