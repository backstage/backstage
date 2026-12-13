---
'@backstage/backend-plugin-api': minor
---

**BREAKING PRODUCERS**: Custom implementations of `HttpRouterService` must implement the new `handle` method. Custom implementations of `HttpAuthService` and `AuditorService` may now receive plain `node:http` requests and responses, and must only rely on their standard properties, such as `req.headers` and `res.setHeader`, rather than Express helpers like `req.get`, `req.originalUrl` or `res.cookie`.

Added `handle` to the `httpRouter` service, which registers a request listener built on the `node:http` request and response types instead of Express. The new `HttpRequestListener` type describes these listeners: each one either responds to a request or calls `next()` to pass it on. The `use` method is now deprecated, and Express routers can be registered with `createExpressHandler` from `@backstage/backend-adapter-express-v4`. See the [migration guide](https://backstage.io/docs/tutorials/http-router-handle-migration) for details:

```ts
import { createExpressHandler } from '@backstage/backend-adapter-express-v4';

httpRouter.handle(createExpressHandler(router));
```

The `httpAuth` service and the `request` option of the `auditor` service now accept any `node:http` request and response, so they work with listeners that don't use Express. Existing code that passes Express requests and responses keeps working.
