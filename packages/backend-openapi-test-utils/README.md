# @backstage/backend-openapi-test-utils

Test utilities for validating Backstage backend routers against their OpenAPI specs. This package is intended to be used as a `devDependency`, so that its dependencies (such as `mockttp`) do not end up in production installs.

## Usage

Wrap your Express app with `wrapServer` in your router tests. Every request and response that passes through it is validated against the OpenAPI spec of the router, and the test fails on any mismatch.

```ts
import { wrapServer } from '@backstage/backend-openapi-test-utils';
import request from 'supertest';

const app = await wrapServer(express().use(router));
await request(app).get('/ping').expect(200);
```

See the [OpenAPI test case validation docs](https://backstage.io/docs/openapi/test-case-validation) for more details.
