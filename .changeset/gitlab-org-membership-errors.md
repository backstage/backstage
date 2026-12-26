---
'@backstage/plugin-catalog-backend-module-gitlab': patch
---

GitLab organization discovery now stops the refresh when group membership data is unavailable instead of treating the group as empty and removing it from the catalog.
