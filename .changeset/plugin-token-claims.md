---
'@backstage/backend-defaults': patch
---

The `issueToken` method of `PluginTokenHandler` now accepts optional `additionalClaims` to include in the issued plugin token. A decorator installed through `pluginTokenHandlerDecoratorServiceRef` can use this to add custom claims to every plugin token. Custom claims can't replace the standard claims of the token.
