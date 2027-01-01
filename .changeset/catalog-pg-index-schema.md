---
'@backstage/plugin-catalog-backend': patch
---

Catalog PostgreSQL migrations now check for existing indexes only in the current schema, so schema-separated catalog databases create their required indexes instead of reusing index metadata from another schema.
