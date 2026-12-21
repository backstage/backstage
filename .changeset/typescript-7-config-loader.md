---
'@backstage/config-loader': patch
---

Configuration schemas declared in TypeScript are now compiled with TypeScript 7, using `ts-json-schema-generator` version 3. The TypeScript compiler now runs in a separate process while the schemas are collected.
