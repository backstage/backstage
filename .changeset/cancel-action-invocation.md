---
'@backstage/backend-plugin-api': minor
'@backstage/backend-test-utils': minor
'@backstage/backend-defaults': patch
---

Pass an optional `AbortSignal` to `ActionsService.invoke` to cancel an action request. Action handlers can use the `signal` in their context to stop work when the caller disconnects.

**BREAKING ALPHA**: If you construct an `ActionsRegistryActionContext` directly, for example in handler tests, supply the required `signal` property. Use `new AbortController().signal` when you do not need to cancel the action.
