---
'@backstage/plugin-auth-backend-module-oidc-provider': minor
---

Updated the OIDC auth provider to `openid-client` v6. The public `OidcAuthResult` type now uses `TokenEndpointResponse` and `UserInfoResponse` instead of the removed `TokenSet` and `UserinfoResponse` types.
