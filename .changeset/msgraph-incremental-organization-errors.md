---
'@backstage/plugin-catalog-backend-module-msgraph-incremental': patch
---

The Microsoft Graph incremental catalog provider now fails the current ingestion burst if it cannot fetch the organization or if the organization transformer throws. This applies to both temporary and permanent errors.
