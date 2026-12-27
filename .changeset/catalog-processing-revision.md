---
'@backstage/plugin-catalog-backend': patch
---

The catalog now discards stale processing results when an entity changes, a refresh is requested, or another worker picks up the same entity. This prevents a slow processor from overwriting newer results. The protection takes full effect once all catalog backend instances have been upgraded.

The migration adds a `processing_revision BIGINT NOT NULL DEFAULT 0` column to `refresh_state`. On MySQL, it requires `ALGORITHM=INSTANT` to avoid copying the table at startup. If your table does not support instant column additions, add the column during a maintenance window before upgrading. The migration skips an existing column.
