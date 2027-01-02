---
'@backstage/plugin-kubernetes-backend': minor
---

**BREAKING**: `KubernetesProxy.createRequestHandler()` now returns the `RequestHandler` type of Express instead of the one of `http-proxy-middleware`. The returned handler works as before, but it no longer has the optional `upgrade` property in its type, which was never set.

Updated `http-proxy-middleware` to version 4, which no longer uses the unmaintained `http-proxy` package. This removes the `util._extend` deprecation warning (DEP0060) that Node.js printed on the first request through the Kubernetes proxy. Log messages about opened and closed WebSocket connections are now written at the `debug` level instead of `info`, and each proxied request is logged at the `debug` level too. Query strings are now left out of the log messages, and a connection to a cluster that breaks in the middle of a response no longer causes a second error.
