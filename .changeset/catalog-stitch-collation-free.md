---
'@backstage/plugin-catalog-backend': patch
---

Made stitching of entities with very many relations or search rows much faster on PostgreSQL. It no longer depends on sorts in the database collation, which could take tens of seconds per stitch for an entity with a hundred thousand relations or more.

Relations in stitched entities are now ordered by plain code unit comparison on every database, instead of by the database collation. Where this changes the order of an entity's relations, that entity is written once more on its next stitch.
