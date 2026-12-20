---
'@backstage/plugin-app': patch
---

The default 404 page now uses Backstage UI. Users can go back to the previous page or follow the support link configured in `app.support.url`.

To customize the page text, use the `notFound.*` keys in the `app` translation namespace. Overrides for `errorPage.*` in `core-components` no longer apply to this page.
