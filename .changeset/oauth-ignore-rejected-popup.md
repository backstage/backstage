---
'@backstage/core-app-api': patch
---

Fixed an issue where completing a previously rejected OAuth popup could sign in a later request for the same provider and scopes.
