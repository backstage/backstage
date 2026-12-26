---
'@backstage/plugin-catalog-backend': patch
---

The catalog now updates registered URLs in place on SCM `location.moved` and `repository.moved` events, preserving the registration ID and `Location` entity reference. If the destination is also moving in the same batch, both registrations are preserved. Otherwise, an existing destination registration takes precedence and the catalog removes only the redundant source registration.
