---
'@backstage/plugin-catalog-backend': patch
---

The catalog now discards processing results if the entity input changes or a refresh is requested during processing. Repeated refresh requests can delay updates until a run finishes without interruption. Overlapping periodic runs alone do not invalidate each other. A parent emitting an unchanged child again no longer interrupts the child's processing or schedules an immediate refresh. The protection takes full effect once all catalog backend instances have been upgraded.

The migration adds a `processing_revision BIGINT NOT NULL DEFAULT 0` column to `refresh_state`. On MySQL, it requires `ALGORITHM=INSTANT` to avoid copying the table at startup. If your table does not support instant column additions, add the column during a maintenance window before upgrading. The migration skips an existing column.
