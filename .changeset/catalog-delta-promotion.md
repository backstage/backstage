---
'@backstage/plugin-catalog-backend': patch
---

Fixed a bug where an entity provider could lose an unchanged child when removing its parent and adding the child directly in the same delta mutation. A later duplicate in the delta can no longer claim a conflicting location key ahead of an earlier addition when a batch insert fails.
