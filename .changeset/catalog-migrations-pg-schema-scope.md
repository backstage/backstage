---
'@backstage/plugin-catalog-backend': patch
---

Scoped PostgreSQL `pg_class`, `pg_index`, and `pg_statistic_ext` existence checks in the `search` table migrations to `current_schema()` so migrations in `pluginDivisionMode: schema` create and drop indexes and extended statistics in the active plugin schema even when another schema in the same database already has identically named objects.
