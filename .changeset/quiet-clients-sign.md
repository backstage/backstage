---
'@backstage/plugin-auth-backend': minor
---

OpenID clients now receive a separate ID token with their client ID as the audience and the original nonce when supplied. Use the access token for Backstage API calls. If a static client uses the reserved ID `backstage`, rename it in both Backstage and the client configuration.
