---
'@backstage/plugin-auth-backend': minor
---

**BREAKING** An OpenID code exchange now returns a separate `id_token` with the client ID as its audience and the original nonce if supplied. If your client uses `id_token` to call Backstage APIs, use `access_token` instead. A code exchange with a scope that excludes `openid` now omits `id_token`. If you need an ID token, request the `openid` scope.

**BREAKING** The auth backend now fails to start if a static client uses the ID `backstage`. Rename that client in both the Backstage configuration and the client application before upgrading.
