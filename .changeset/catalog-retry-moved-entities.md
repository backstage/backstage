---
'@backstage/plugin-catalog-backend': patch
---

Fixed a bug that could leave entities missing from the catalog after a move between locations. Once orphan cleanup removes the old entry, the next refresh of the new location imports the entity even if the file is unchanged.
