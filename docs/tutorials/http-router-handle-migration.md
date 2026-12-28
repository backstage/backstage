---
id: http-router-handle-migration
title: Migrating to httpRouter.handle
description: How to move backend plugins from the deprecated httpRouter.use method to httpRouter.handle
---

The `httpRouter` core service used to accept only Express handlers through its
`use` method. It now has a `handle` method that accepts request listeners built
on the `node:http` request and response types, so the framework no longer
depends on a specific version of Express. The `use` method is deprecated and
will be removed in a future release, before Express v4 reaches its end of life.

Your plugin keeps its Express routers. The
`@backstage/backend-adapter-express-v4` package turns them into request
listeners, so most plugins migrate by changing a single line.

## Migrate a plugin

1. Add the adapter package to your backend plugin:

   ```bash title="From your Backstage root directory"
   yarn --cwd plugins/<your-plugin>-backend add @backstage/backend-adapter-express-v4
   ```

   The adapter needs Express v4, which your plugin most likely already depends
   on. If it only depends on `express-promise-router`, add `express@^4` as well.

1. Replace each call to `httpRouter.use` with `httpRouter.handle`, wrapping the
   handler in `createExpressHandler`:

   ```ts title="plugins/<your-plugin>-backend/src/plugin.ts"
   /* highlight-add-next-line */
   import { createExpressHandler } from '@backstage/backend-adapter-express-v4';

   // ...

   /* highlight-remove-next-line */
   httpRouter.use(await createRouter({ httpAuth, logger }));
   /* highlight-add-start */
   httpRouter.handle(
     createExpressHandler(await createRouter({ httpAuth, logger })),
   );
   /* highlight-add-end */
   ```

1. If your plugin called `httpRouter.use` more than once, pass the handlers to a
   single `createExpressHandler` call, in the same order:

   ```ts
   httpRouter.handle(createExpressHandler(router, otherRouter, errorHandler));
   ```

   This matters for Express error handlers, the ones with four parameters. An
   error handler only handles errors from handlers in the same
   `createExpressHandler` call. Errors that reach the end of a call go to the
   framework, which responds with its standard error response, as before.

Your routes, auth policies and tests otherwise work as before. Requests that
your router does not respond to are passed on to listeners registered after
it, and receive a 404 response if none of them respond.

## Update your tests

Tests that start the plugin with `startTestBackend`, or that test the router
directly with `supertest`, need no changes.

Tests that use `mockServices.httpRouter.mock()` and assert on calls to `use`
need to assert on `handle` instead. The argument is now a request listener
rather than your router, so prefer testing the plugin through
`startTestBackend` over inspecting the argument.

## Behavior changes that apply to all plugins

These changes come with the same release, whether or not you migrate:

- Plugin base paths are matched case-sensitively. A request to
  `/api/Catalog/entities` no longer reaches the `catalog` plugin, and receives a
  404 response. Check that clients and proxies call your plugin with the exact
  plugin ID.
- Auth policy paths are matched case-sensitively. An `unauthenticated` policy
  for `/static` no longer applies to `/STATIC`, so such requests require
  credentials.

## Custom service implementations

If you implement the `httpRouter` service yourself instead of using the one
from `@backstage/backend-defaults`, add a `handle` method to your
implementation. Requests that a listener passes on with `next()` should
continue to the next registered listener.

The `httpAuth` and `auditor` services now accept `node:http` requests and
responses. Code that calls these services with Express requests and responses
keeps working without changes.

If you implement either of these services yourself, your implementation may
now receive plain `node:http` requests and responses from plugins that don't
use Express. Rely only on their standard properties, such as `req.headers`,
`req.url` and `res.setHeader`, instead of Express helpers like `req.get`,
`req.originalUrl` or `res.cookie`. Code that reads Express-only properties from
the `request` option of the `auditor` service no longer compiles.

## Without Express

Request listeners don't need Express at all. See the
[HTTP router service documentation](../backend-system/core-services/http-router.md)
for how listeners work, and for an example that uses the `node:http` request
and response directly.
