---
'@backstage/plugin-scaffolder-backend': minor
---

Applied `templateExecutePermission` to Software Template execution (`POST /v2/tasks`, `POST /v2/tasks/:taskId/retry`, and callers such as the `execute-template` action) so permission policies can allow or deny running individual templates without hiding them from the catalog or parameter schema endpoint. Permission policies that deny unknown permissions must explicitly allow `scaffolder.template.execute` to retain existing template execution access.
