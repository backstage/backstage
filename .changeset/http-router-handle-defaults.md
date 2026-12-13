---
'@backstage/backend-defaults': minor
---

**BREAKING**: Plugin base paths and auth policy paths are now matched case-sensitively. For example, a request to `/api/Catalog/entities` no longer reaches the `catalog` plugin and receives a 404 response, and an `unauthenticated` auth policy for `/static` no longer applies to `/STATIC`.

The default `httpRouter` service implementation supports the new `handle` method, and the default `httpAuth` and `auditor` implementations no longer rely on Express request and response helpers. The `getTokenFromRequest` option of `DefaultHttpAuthService` now receives a `node:http` request. Custom `getTokenFromRequest` functions should read only standard request properties, such as `req.headers`, rather than Express helpers like `req.get` or `req.cookies`.
