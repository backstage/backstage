---
'@backstage/frontend-app-api': patch
'@backstage/plugin-app': patch
---

Fixed public sign-in entry points failing to start when the shared app configuration contains route bindings for plugins that are only installed in the protected app. Route bindings are still validated in apps that use the standard app routes.
