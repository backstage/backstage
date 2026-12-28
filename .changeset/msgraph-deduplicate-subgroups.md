---
'@backstage/plugin-catalog-backend-module-msgraph': patch
---

Fixed duplicate group emissions and repeated membership requests when
`includeSubGroups` is enabled. Groups are deduplicated by catalog entity
reference, preserving existing names and namespaces from both query and
membership results. When both results produce the same reference, the configured
query supplies the entity properties.
