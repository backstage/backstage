---
'@backstage/plugin-catalog-backend': patch
---

A provider can now remove a parent and add its child directly in the same delta mutation, even if the child's definition is unchanged. The provider's candidate has its own `metadata.uid`, independent of any parent that also emits the child.
