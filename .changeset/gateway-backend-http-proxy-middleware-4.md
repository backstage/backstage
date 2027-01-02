---
'@backstage/plugin-gateway-backend': patch
---

Updated `http-proxy-middleware` to version 4, which no longer uses the unmaintained `http-proxy` package. This removes the `util._extend` deprecation warning (DEP0060) that Node.js printed on the first proxied request. Requests are forwarded to the same paths as before, and connections to other backends are still not kept alive. The `Expect` header is no longer forwarded. If another backend drops the connection in the middle of a response, the client now gets an error instead of a response that looks complete.
