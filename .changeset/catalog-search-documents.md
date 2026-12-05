---
'@backstage/plugin-catalog-backend': minor
---

Added an experimental, opt-in `search_documents` table on PostgreSQL that holds one JSONB document per entity with all of its searchable fields, along with a few fixed columns for the most common filter keys. When the new `catalog.experimental.documentQueries` config flag is enabled, the stitcher writes a document for every entity it publishes, and a background task fills in documents for existing entities. Once every entity has a document, entity queries, counts and facets use it instead of the `search` table, which makes filtered and paginated queries considerably faster on large catalogs. The `search` table is unchanged and remains in use when the flag is off and on other databases.

A database trigger removes the document of an entity whenever it is published without a new one, for example by a replica with the flag disabled or by an older version of the catalog, so documents never describe an outdated version of an entity.
