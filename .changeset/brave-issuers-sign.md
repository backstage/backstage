---
'@backstage/backend-defaults': patch
---

Plugin-to-plugin tokens now include an `iss` (issuer) claim set to the external base URL of the issuing plugin. Backends on older versions ignore the claim.
