---
'@backstage/plugin-catalog-backend-module-gitlab': patch
'@backstage/plugin-catalog-backend-module-bitbucket-server': patch
'@backstage/plugin-catalog-backend-module-gitea': patch
---

Catalog discovery now stops the refresh if a catalog file check fails due to rate limiting (HTTP 429) or a server error (HTTP 5xx). This prevents incomplete refreshes from removing existing locations or adding unverified ones.
