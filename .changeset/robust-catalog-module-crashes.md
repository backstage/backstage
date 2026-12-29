---
'@backstage/plugin-catalog-backend-module-msgraph': patch
---

Fixed failures while reading Microsoft Graph group members and users being reported as unhandled promise rejections, which could crash the backend.
