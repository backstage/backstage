---
'@backstage/plugin-catalog-backend-module-gitlab': patch
'@backstage/plugin-catalog-backend-module-bitbucket-server': patch
'@backstage/plugin-catalog-backend-module-gitea': patch
'@backstage/plugin-catalog-backend-module-msgraph-incremental': patch
---

Temporary errors from the source system, such as server errors or rate limiting, now fail the refresh instead of being treated as missing data. Previously, such errors could cause existing entities to be removed from the catalog until the next successful refresh.
