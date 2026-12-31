---
'@backstage/cli': patch
---

The `asset-types` declarations no longer reference the `react-dom` types, which they don't use and which the package doesn't depend on. The Jest and Node.js configuration files that load a CLI module, such as `config/nodeTransform.cjs`, now report the module as missing only when the module itself is missing. When one of its dependencies is missing, the original error is shown, which names that dependency.
