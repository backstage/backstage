---
'@backstage/backend-plugin-api': patch
---

The `addWebSocketHandler` documentation no longer says that upgrade handlers in Express routes must migrate, since such handlers work again. New upgrade handlers should still use `addWebSocketHandler`.
