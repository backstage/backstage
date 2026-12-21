---
'@backstage/plugin-auth-backend': patch
---

Fixed a race condition in the OIDC server where concurrent token exchange or authorization session resolution requests could reuse a single-use authorization code or overwrite an already resolved authorization session.
