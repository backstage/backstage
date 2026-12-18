---
'@backstage/backend-plugin-api': minor
'@backstage/backend-defaults': patch
'@backstage/backend-test-utils': minor
---

The alpha Actions Registry and its test utilities now support `registerStandard` for schemas that implement both Standard Schema validation and Standard JSON Schema conversion to draft-07. Plugins can reuse these schemas for action input, output, and secrets. Existing Zod callbacks continue to work with `register`.
