---
'@backstage/plugin-catalog-backend-module-msgraph': patch
---

Fixed duplicate group imports and repeated membership requests when `includeSubGroups` is enabled. Groups also returned by the configured query now consistently use those properties and respect custom transformer exclusions.
