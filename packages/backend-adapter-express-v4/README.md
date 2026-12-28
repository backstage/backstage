# @backstage/backend-adapter-express-v4

Registers [Express](https://expressjs.com) v4 routers and middleware with the
Backstage backend [HTTP router service](https://backstage.io/docs/backend-system/core-services/http-router).

The HTTP router service accepts request listeners built on the `node:http`
request and response types. This package runs Express handlers inside such a
listener, so that they keep the request and response helpers they rely on, such
as `req.query`, `req.ip` and `res.json`.

## Installation

Express v4 is a peer dependency, so install it alongside the adapter. The
example below also uses `express-promise-router`, so that rejections from async
route handlers are passed on as errors:

```sh
yarn --cwd plugins/<your-plugin>-backend add @backstage/backend-adapter-express-v4 express@^4 express-promise-router
```

## Usage

```ts
import { createExpressHandler } from '@backstage/backend-adapter-express-v4';
import Router from 'express-promise-router';

const router = Router();
router.get('/hello', async (_req, res) => {
  res.json({ hello: 'world' });
});

httpRouter.handle(createExpressHandler(router));
```

Requests that none of the handlers respond to are passed on to the next
listener registered with the HTTP router service, and errors are passed to the
framework, which turns them into error responses.
