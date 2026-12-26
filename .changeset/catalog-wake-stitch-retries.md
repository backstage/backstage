---
'@backstage/plugin-catalog-backend': patch
---

On PostgreSQL, new stitch requests and entity deletions now interrupt retry delays, even if a retry is already running. When upgrading from a version without atomic stitch publication, stop older catalog instances before running migrations to prevent interrupted workers from publishing stale data.
