---
'@backstage/backend-defaults': patch
---

Upgrade requests to paths without a registered WebSocket route reach the regular HTTP routes again, as they did before Backstage 1.57. Upgrade handlers in Express routes, such as the Kubernetes proxy, work again when a plugin such as signals registers a WebSocket route.
