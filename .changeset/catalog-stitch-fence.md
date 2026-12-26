---
'@backstage/plugin-catalog-backend': patch
---

Fixed a race on PostgreSQL where overlapping stitches could leave an outdated entity published after its contents changed and then reverted.
