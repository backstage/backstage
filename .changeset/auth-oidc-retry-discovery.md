---
'@backstage/plugin-auth-backend-module-oidc-provider': patch
---

Fixed sign-in failing until the backend was restarted when the identity provider was unavailable while Backstage started. A failed discovery of the identity provider's metadata is now retried on the next sign-in, token refresh, or logout.
