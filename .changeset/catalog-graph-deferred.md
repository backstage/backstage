---
'@backstage/plugin-catalog-graph': patch
---

The plugin can now be deferred by apps that enable deferred loading, so that it is only loaded once its entity card is rendered or its page is visited. The type of `catalogGraphRouteRef` now records the ID of the page that it is used with, and the hooks of the plugin accept the catalog graph API being provided as a promise.
