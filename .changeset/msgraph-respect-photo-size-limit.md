---
'@backstage/plugin-catalog-backend-module-msgraph': patch
---

Fixed imported user photos exceeding the 120-pixel height limit when Microsoft Graph returns larger photos first. Photos are now omitted if no available size fits the limit, avoiding oversized images in catalog entities.
