---
'@backstage/backend-plugin-api': minor
'@backstage/backend-test-utils': minor
'@backstage/backend-defaults': patch
---

Pass an optional `AbortSignal` to `ActionsService.invoke` to cancel an action request. Action handlers can use the optional `signal` in their context to stop work when the caller disconnects.
