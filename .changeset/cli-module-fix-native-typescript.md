---
'@backstage/cli-module-maintenance': patch
---

`repo fix` now updates the source of CLI modules in your workspace so that Node.js can load it directly, by adding explicit `.ts` extensions to relative imports and replacing the `package.json` import with a `createRequire` based read. This fixes errors such as `ERR_IMPORT_ATTRIBUTE_MISSING` and `ERR_MODULE_NOT_FOUND` when running the CLI with a CLI module that was created from an earlier template.
