---
'@backstage/plugin-catalog-backend-module-msgraph': patch
---

Fixed user and group photos exceeding the requested maximum height when Microsoft
Graph returns larger photos first. Both size-limited photo APIs now omit the photo
when no available size fits. This keeps imported user photos within their
120-pixel height limit.
