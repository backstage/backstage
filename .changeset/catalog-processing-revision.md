---
'@backstage/plugin-catalog-backend': patch
---

The catalog now discards stale results when input changes or a refresh is requested during processing. Repeated refresh requests can delay updates. Orphaning or reclaiming an unchanged child no longer interrupts processing.

If your MySQL table doesn't support instant column additions, add `processing_revision BIGINT NOT NULL DEFAULT 0` to `refresh_state` before upgrading.
