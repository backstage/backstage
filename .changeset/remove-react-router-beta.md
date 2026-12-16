---
'@backstage/core-app-api': patch
'@backstage/core-components': patch
'@backstage/dev-utils': patch
'@backstage/frontend-plugin-api': patch
---

Removed the remaining support for React Router v6 beta. These packages already required a stable React Router v6 version, so apps that have completed the [React Router stable migration](https://backstage.io/docs/tutorials/react-router-stable-migration) are unaffected.
