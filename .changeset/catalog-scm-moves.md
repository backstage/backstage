---
'@backstage/plugin-catalog-backend': patch
---

The catalog now updates registered URLs in place on SCM `location.moved` and `repository.moved` events, preserving the registration ID and `Location` entity reference. If the destination URL is already registered, the catalog keeps that registration and removes only the redundant source registration.
