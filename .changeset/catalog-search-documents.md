---
'@backstage/plugin-catalog-backend': minor
---

Added an experimental, opt-in `search_documents` table on PostgreSQL that holds one JSONB document per entity with all of its searchable fields, along with a few fixed columns for the most common filter keys. When the new `catalog.experimental.documentQueries` config flag is enabled, the stitcher writes a document for every entity it publishes, and a background task fills in documents for existing entities. Once every published entity has a current document, the catalog can use this index to speed up filtered and paginated queries, counts and facets. The existing search index remains available. Other databases ignore the setting.

Enable the option consistently on all catalog instances. Entities published by a writer with the option disabled can temporarily disappear from document queries until the next backfill. If you use separate migration and runtime roles, grant the runtime role `SELECT` and `DELETE` on `search_documents` even when the option is disabled, since a database trigger removes obsolete documents. When enabling the option, also grant `INSERT` and `UPDATE` on that table.
