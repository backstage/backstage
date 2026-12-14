---
'@backstage/backend-openapi-utils': patch
'@backstage/backend-openapi-test-utils': patch
---

Updated dependency `mockttp` to `^4.7.0`. This removes `@graphql-tools/utils` 8.x from the dependency tree, which is affected by CVE-2026-104852.
