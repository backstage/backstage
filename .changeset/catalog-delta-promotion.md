---
'@backstage/plugin-catalog-backend': patch
---

Providers can now remove a parent and add its child directly in the same delta mutation, even when the child's definition is unchanged.
