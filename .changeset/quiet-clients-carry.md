---
'@backstage/plugin-auth-backend': patch
---

Access tokens issued through the OAuth authorization code flow now include a `client_id` claim identifying the OAuth client. Refreshed access tokens retain the original client ID.
