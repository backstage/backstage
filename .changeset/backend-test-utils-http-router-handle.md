---
'@backstage/backend-test-utils': patch
---

Added `handle` to the mock implementation of the `httpRouter` service, and the mock implementation of the `httpAuth` service now accepts plain `node:http` requests and responses. The mock `issueUserCookie` now appends its cookie with `res.appendHeader` instead of replacing existing cookies with `res.setHeader`, matching the default implementation, so test doubles passed as the response need to provide `appendHeader`.
