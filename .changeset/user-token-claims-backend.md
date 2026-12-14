---
'@backstage/plugin-auth-backend': patch
---

Sign-in resolvers can now pass `tokenClaims` and `userInfo` to `ctx.issueToken`. Token claims are included in every token issued for the user, including limited user tokens sent along with on-behalf-of requests, and tokens issued to OpenID Connect clients, both initially and when refreshed through offline access. User info is stored and made available through the user info endpoint, but not included in tokens. Only add `tokenClaims` once every backend in your deployment has been upgraded to a version of `@backstage/backend-defaults` that supports them, otherwise on-behalf-of requests from backends running older versions will fail.
