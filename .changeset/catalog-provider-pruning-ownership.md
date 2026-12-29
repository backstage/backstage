---
'@backstage/plugin-catalog-backend': patch
---

Fixed a race where removing an entity through an entity provider could also delete an entity and its descendants after another source had taken ownership. On MySQL, provider removals now distinguish provider names that differ only in case.
