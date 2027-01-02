---
'@backstage/core-plugin-api': minor
'@backstage/core-app-api': minor
'@backstage/core-compat-api': patch
'@backstage/core-components': patch
---

Removed React 17 from the `react`, `react-dom` and `@types/react` peer dependency ranges, which are now `^18.0.0`. These packages already depended on packages that require React 18.
