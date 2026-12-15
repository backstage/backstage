---
'@backstage/plugin-auth-backend': patch
---

Added support for the experimental `userTokenClaimsExtensionPoint` from `@backstage/plugin-auth-node/alpha`, which adds custom claims to issued user tokens. The claims are also included in the limited user tokens that backends send along with on-behalf-of requests, so only install user token claims providers once every backend in your deployment is running Backstage 1.58 or later.
