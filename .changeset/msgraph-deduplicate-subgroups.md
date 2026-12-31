---
'@backstage/plugin-catalog-backend-module-msgraph': patch
---

Fixed duplicate Group entities and repeated membership requests when
`includeSubGroups` is enabled. Groups are deduplicated by Microsoft Graph ID.
The configured query determines the canonical entity for groups that it returns,
including its name, namespace, properties, and custom transformer exclusions.

Duplicate entities previously emitted under other names or namespaces are
removed. Ownership references to discarded identities will no longer resolve and
must be updated. With a restricted `group.select`, include `mailNickname`,
`securityEnabled`, and `mail` to obtain the intended default names and email
addresses.
