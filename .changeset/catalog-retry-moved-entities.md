---
'@backstage/plugin-catalog-backend': patch
---

Fixed a bug that could leave entities missing from the catalog after a move between locations. The new location can supply its own candidate before orphan cleanup removes the old one. If it has already processed successfully, the catalog can publish it after cleanup without another location refresh.
