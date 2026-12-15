---
'@backstage/repo-tools': patch
---

OpenAPI generation no longer fails on duplicate or unused imports in generated server and client code. Imports in generated files are now organized with TypeScript before ESLint fixes are applied.
