---
'@backstage/plugin-catalog-backend-module-bitbucket-server': patch
---

With `validateLocationsExist` enabled, Bitbucket Server discovery now stops the refresh if a catalog file request fails to complete, is rate limited (HTTP 429), or returns a server error (HTTP 5xx). This prevents incomplete refreshes from removing existing locations or adding unverified ones.
