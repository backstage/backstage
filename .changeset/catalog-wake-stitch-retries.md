---
'@backstage/plugin-catalog-backend': patch
---

On PostgreSQL, new stitch requests and entity deletions no longer have to wait for a previous failed stitch’s retry delay to expire.
