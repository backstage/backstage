---
'@backstage/core-components': patch
---

Deprecated `ErrorPage` and `ErrorPageClassKey`. In the new frontend system, use `NotFoundErrorPage` from `@backstage/frontend-plugin-api` for missing pages or `ErrorDisplay` from the same package for retryable plugin errors. Pass the plugin, error, and reset callback to `ErrorDisplay`. For other status pages, compose your own page using `@backstage/ui`.
