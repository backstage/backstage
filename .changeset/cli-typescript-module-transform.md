---
'@backstage/cli': patch
---

Fixed an issue where running `backstage-cli` with a local TypeScript CLI module failed with `ERR_IMPORT_ATTRIBUTE_MISSING` or `ERR_MODULE_NOT_FOUND` because the Node.js TypeScript transform was not registered before importing the module.
