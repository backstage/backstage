---
'@backstage/plugin-proxy-node': minor
---

**BREAKING ALPHA**: The `ProxyConfig` type used by `proxyEndpointsExtensionPoint` no longer extends the options of `http-proxy-middleware`, and the package no longer depends on `http-proxy-middleware`. The type now describes the same endpoint format as the `proxy.endpoints` configuration: `target` is a required URL string, `pathRewrite` only accepts a map from patterns to replacements, and options that take functions or objects, such as `onProxyReq`, `router` or `agent`, are no longer part of it. Commonly used options such as `secure`, `ws`, `xfwd`, `followRedirects`, `timeout` and `proxyTimeout` are still available. The `reviveRequestBody` option is deprecated, since it has no effect; use the `proxy.reviveConsumedRequestBodies` configuration instead.
