---
'@backstage/plugin-auth-node': patch
'@backstage/plugin-auth-backend': patch
'@backstage/backend-defaults': patch
---

Added `tokenClaimsProviderServiceRef`, which lets you add custom claims to user tokens and plugin-to-plugin tokens as they are issued. Each provider is called with details of the token being issued and returns the claims to add. Any number of providers can be installed, and token issuing fails if a provider sets a built-in claim, or if a claim is set more than once.

Custom user token claims are also included in the limited user tokens that backends send along with on-behalf-of requests. Only install a token claims provider once every backend in your deployment has been upgraded to this release, otherwise on-behalf-of requests from backends running older versions will fail.
