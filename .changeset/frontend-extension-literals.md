---
'@backstage/frontend-plugin-api': minor
---

Extensions made with the `make` and `makeWithOverrides` methods of a blueprint, and plugins created with `createFrontendPlugin`, now record the literal values that they were created with in a type-only `literals` property, described by the new `ExtensionDefinitionLiterals` and `FrontendPluginLiterals` types. This includes the literal params and the names of all params of an extension, its `attachTo`, `disabled` and `if` options, and the ID, title and extension IDs of a plugin. For `ApiBlueprint`, the IDs of the API ref and its dependencies are recorded, along with whether the ref declares that the API may be a promise. For `makeWithOverrides`, the params that the factory passes to the original factory are recorded if the factory returns its result, along with the config keys that the overrides add and whether they replace the outputs. The property never exists at runtime. It lets tools read what a plugin declares from its emitted type declarations, without running the plugin code.

When a route ref that was created with an `extensionId` is passed to a page or sub-page, the `extensionId` is recorded in the literals of the extension, so that tools can tell which route of a plugin a page uses.

The params that are passed to the original factory in `makeWithOverrides` are now checked in the same way as those passed to `make`, which means that unknown params on a params object declared `as const` are rejected.
