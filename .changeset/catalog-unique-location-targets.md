---
'@backstage/plugin-catalog-backend': patch
---

Registered locations are now unique per type and target, enforced by the database. Concurrent registrations of the same target no longer create duplicate locations, and existing duplicates are removed when the database is migrated, keeping one of each. Location types and targets are also compared exactly on MySQL, where they used to be compared case-insensitively.
