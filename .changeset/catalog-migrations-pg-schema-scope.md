---
'@backstage/plugin-catalog-backend': patch
---

Fixed PostgreSQL `search` table migrations when using `pluginDivisionMode: schema` so `search` indexes and extended statistics are created even when another schema in the same database already has them, preventing missing indexes that broke entity stitching.
