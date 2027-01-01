---
'@backstage/plugin-catalog-backend': patch
---

If removing a parent deletes a child that the provider adds directly in the same delta mutation, the catalog now recreates the child even if its definition is unchanged. The recreated child may receive a new `metadata.uid`. A later duplicate in the delta can no longer claim a conflicting location key ahead of an earlier addition when a batch insert fails.
