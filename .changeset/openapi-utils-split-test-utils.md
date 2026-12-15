---
'@backstage/backend-openapi-utils': minor
---

**BREAKING**: The `@backstage/backend-openapi-utils/testUtils` entry point has been removed, together with the `mockttp` and `get-port` dependencies that came with it. Install `@backstage/backend-openapi-test-utils` as a development dependency and import `wrapServer` from there instead. Its usage is unchanged.
