---
'@backstage/plugin-auth-backend': patch
---

Added an experimental `auth.experimentalUserIdentityProofClientId` configuration option. When enabled, the limited user tokens that backends send along with on-behalf-of requests include the `client_id` claim of user tokens that were issued to an OAuth client, which makes the client available to all backends and to permission policies. Only enable the option once every backend in your deployment has been upgraded to a version of `@backstage/backend-defaults` that supports it, otherwise on-behalf-of requests for these tokens from backends running older versions will fail.
