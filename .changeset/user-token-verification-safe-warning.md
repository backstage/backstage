---
'@backstage/backend-defaults': patch
---

User and plugin token verification warnings now report diagnostics such as verification error codes without logging token contents, including custom claims and delegated user tokens.
