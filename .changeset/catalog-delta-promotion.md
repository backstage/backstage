---
'@backstage/plugin-catalog-backend': patch
---

If removing a parent deletes a child that the provider adds directly in the same delta mutation, the catalog now recreates the child even if its definition is unchanged. The recreated child may receive a new `metadata.uid`.
