---
'@backstage/backend-defaults': patch
---

Backend plugins can now use `createOAuthClientSigner` from `@backstage/backend-defaults/auth` to sign OAuth client assertions with RS256 and publish the matching rotating public keys.
