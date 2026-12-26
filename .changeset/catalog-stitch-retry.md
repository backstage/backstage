---
'@backstage/plugin-catalog-backend': patch
---

On PostgreSQL, new catalog updates and deletions no longer wait for the retry delay of a previous failed stitch. In-progress stitches keep their lease.
