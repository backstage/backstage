---
'@backstage/config-loader': patch
---

Fixed a potential mismatch between the TypeScript version used to create the compiler program and the one used by `ts-json-schema-generator` when collecting config schemas. Both now always use the same TypeScript instance, the one provided by `ts-json-schema-generator`, and the direct `typescript` dependency of `@backstage/config-loader` was removed.
