---
'@backstage/plugin-catalog-backend': patch
---

Fixed a bug where the catalog failed to recreate an unchanged child deleted by parent removal even though the provider added the child directly in the same delta mutation. A later duplicate in the delta can no longer claim a conflicting location key ahead of an earlier addition when a batch insert fails.
