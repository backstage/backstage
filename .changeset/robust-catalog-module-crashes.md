---
'@backstage/plugin-catalog-backend-module-msgraph': patch
'@backstage/plugin-catalog-backend-module-openapi': patch
'@backstage/plugin-catalog-backend-module-backstage-openapi': patch
---

Fixed crashes on unexpected input, including API entities without a `spec`, plugin OpenAPI specs without any `paths`, and failures while reading Microsoft Graph members that could surface as unhandled promise rejections.
