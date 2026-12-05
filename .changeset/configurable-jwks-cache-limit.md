---
'@backstage/backend-defaults': patch
---

Added a `backend.auth.jwksCacheLimit` configuration option that controls how many JWKS endpoints each plugin caches keys for when verifying tokens. The default stays at 100. Raise it if discovery resolves many different base URLs for the same plugin, so that keys aren't fetched again over and over.
