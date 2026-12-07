---
'@backstage/plugin-catalog-backend': patch
---

Made stitching of entities with very many relations much faster on PostgreSQL. Relations are now sorted in the backend instead of in the database, and for entities with very many search rows, those rows are compared with the desired rows in the backend so that only the changed rows are written. Both previously depended on database sorts in the database collation, which could take many seconds per stitch for entities with a hundred thousand relations or more.

Relations in stitched entities are now ordered by plain code unit comparison on every database, instead of by the database collation. Where this changes the order of an entity's relations, that entity is written once more on its next stitch.
