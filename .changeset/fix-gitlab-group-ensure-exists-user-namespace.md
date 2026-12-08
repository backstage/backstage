---
'@backstage/plugin-scaffolder-backend-module-gitlab': patch
---

`gitlab:group:ensureExists`: allow owner to be an existing GitLab user namespace when no subgroups are requested (updating the `groupId` output description to clarify it can also hold the user namespace id), and fail with a descriptive error if subgroups are specified under a personal namespace.
