---
'@backstage/backend-plugin-api': minor
'@backstage/backend-defaults': patch
'@backstage/backend-test-utils': minor
---

The alpha Actions Registry and its test utilities now accept schemas directly in `register` if they support Standard Schema validation and Standard JSON Schema conversion to draft-07. Upgrade the backend registry before deploying plugins that pass schemas directly. Zod v3 callbacks are deprecated.

**BREAKING ALPHA**: If you supply explicit type arguments to `register`, remove them so TypeScript can infer the schema types. The types `ActionsRegistryActionOptions`, `ActionsRegistryActionContext`, and `ActionsRegistryActionExample` now take one type argument for the entire `schema` object. Existing calls with inferred Zod callbacks continue to work.

The registry validates input and secrets before the handler runs and validates the handler's output before returning it. Input validation errors can identify declared top-level fields without exposing validator messages or dynamic paths. Each step applies any transformations defined by the schema. Discovery schemas and examples describe the values callers send and receive.

**BREAKING PRODUCERS**: Custom implementations and mocks of `ActionsRegistryService` must support both forms of `register`. Check for `~standard` on the input schema before treating it as a callback. Some Standard Schema implementations are functions.
