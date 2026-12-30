---
'@backstage/plugin-catalog-backend': patch
---

On PostgreSQL, new stitch requests and entity deletions no longer have to wait for a previous failed stitch’s retry delay to expire.

During a rolling upgrade, older catalog instances can still publish the result of an interrupted retry, leaving stale data visible until the next stitch request. To avoid this risk, stop older catalog instances before running the database migrations.
