---
'@backstage/plugin-catalog-backend-module-msgraph': patch
---

Fixed duplicate group imports and repeated membership requests when `includeSubGroups` is enabled. Groups also returned by the configured query now consistently use those properties and respect custom transformer exclusions.

When a restricted `group.select` previously caused the same group to be imported
under different names, only the entity based on the query result is retained.
Include `mailNickname`, `securityEnabled`, and `mail` in `group.select` to
retain names and email addresses previously supplied by membership results.
Review ownership references to any removed group names.
