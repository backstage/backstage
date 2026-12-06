---
'@backstage/cli': minor
---

**BREAKING**: Removed `@backstage/cli/config/nodeTransformHooks.mjs`. Load `@backstage/cli/config/nodeTransform.cjs` with `--require` instead of registering that file with `module.register()`.
