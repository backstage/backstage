---
'@backstage/plugin-catalog-backend': patch
---

Deleting an entity by UID now rolls back if the catalog cannot schedule updates to related entities, instead of leaving stale relations behind.
