---
'@backstage/plugin-catalog-backend': minor
---

Added an experimental, opt-in `search_documents` table on PostgreSQL that holds one JSONB document per entity with all of its searchable fields, along with a few fixed columns for the most common filter keys. The stitcher now always keeps it up to date, and a new `catalog.experimental.documentQueries` config flag enables a background task that fills it in for existing entities. Once every entity has a document, entity queries, counts and facets use it instead of the `search` table, which makes filtered and paginated queries considerably faster on large catalogs. The `search` table is unchanged and remains in use when the flag is off and on other databases.
