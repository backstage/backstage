---
'@backstage/plugin-auth-backend': patch
---

User tokens issued to OpenID Connect clients and refreshed through offline access now include the claims from the last time the user signed in, including any custom claims added by the sign-in resolver. Previously these tokens only included the user entity reference.
