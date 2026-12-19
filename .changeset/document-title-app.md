---
'@backstage/plugin-app': patch
---

Added the `api:app/document-title` extension, which sets the browser's document title from the titles of the current page and sub-page, followed by the `app.title` configuration value. The format can be changed through the `template`, `separator`, and `order` extension configuration, or by overriding the extension. Components that still set the title through `react-helmet`, such as the `Header` from `@backstage/core-components`, compete with it, so move pages that use them over to `usePageTitle` and `useNestedPageTitle` from `@backstage/frontend-plugin-api`.
