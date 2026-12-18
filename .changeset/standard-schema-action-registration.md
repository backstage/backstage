---
'@backstage/backend-plugin-api': minor
'@backstage/backend-defaults': patch
'@backstage/backend-test-utils': minor
---

The alpha Actions Registry and its test utilities now support `registerStandard` for schemas that implement Standard Schema validation and Standard JSON Schema conversion to draft-07. Existing Zod callbacks continue to work with `register`.

With `registerStandard`, the registry validates input and secrets before the handler runs and validates the handler's output before returning it. Each step applies any transformations defined by the schema. Discovery schemas and examples describe the values callers send and receive.
