---
'@backstage/plugin-catalog': minor
---

Fixed `CatalogTable` remounting every row on each re-render, which made the table flicker when starring an entity. Rows now get a stable `id` based on the entity ref, and `CatalogTableRow` has a new optional `id` field.
