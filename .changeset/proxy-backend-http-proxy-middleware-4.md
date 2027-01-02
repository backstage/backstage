---
'@backstage/plugin-proxy-backend': patch
---

Updated `http-proxy-middleware` to version 4, which no longer uses the unmaintained `http-proxy` package. This removes the `util._extend` deprecation warning (DEP0060) that Node.js printed on the first proxied request. Path rewrites still match the full request path, requests reach the same target paths, and connections to the target are still not kept alive.

There are a few small differences:

- If the target drops the connection in the middle of a response, the client now gets an error instead of a response that looks complete.
- With `xfwd: true`, incoming `X-Forwarded-For`, `X-Forwarded-Port` and `X-Forwarded-Proto` headers that are listed in `allowedHeaders` are forwarded unchanged, without the values of the current request added to them.
- With `followRedirects: true`, credentials are no longer sent on redirects to a subdomain of the target. Only responses with status 301, 302, 303, 307 and 308 are followed. After 21 redirects, or when a location is invalid or doesn't use HTTP or HTTPS, the client gets the last redirect instead of a 500 response. This also applies to redirects to IPv6 addresses, which can no longer be followed.
- The `Expect` header is no longer forwarded, even if it is listed in `allowedHeaders`.
- The `hostRewrite`, `autoRewrite` and `protocolRewrite` options now also apply to the location of responses with status 303.
- The proxy no longer logs a line for each endpoint at startup.
- Log messages about opened and closed WebSocket connections are now written at the `debug` level instead of `info`.
