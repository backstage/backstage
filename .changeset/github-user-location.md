---
'@backstage/plugin-catalog-backend-module-github': patch
---

The GitHub org users query now fetches each user's profile `location`. The default user transformer stores it in the `github.com/user-location` annotation when it is set.
