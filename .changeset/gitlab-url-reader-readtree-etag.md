---
'@backstage/backend-defaults': patch
---

Use the branch head commit (`GET /projects/:id/repository/branches/:branch`) instead of path-filtered commits as the `GitlabUrlReader.readTree` ETag so merged commits with older timestamps do not serve stale trees.
