---
'@backstage/plugin-scaffolder-backend-module-gitlab': patch
---

Skip branch and merge request creation in `publish:gitlab:merge-request` when `commitAction` is `auto`, the source branch does not already exist, and all source files already match the target branch, omitting `mergeRequestUrl` from the action output.
