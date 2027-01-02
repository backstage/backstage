---
'@backstage/plugin-auth-backend': patch
---

Add RFC 9207 issuer identification for OAuth authorization responses from auth backends using an HTTPS issuer. Clients can discover support and verify the issuer on successful callbacks, consent denials, and request errors sent to a validated redirect URI.
