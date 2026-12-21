---
'@backstage/repo-tools': patch
---

Moved to TypeScript 7. The `type-deps` command and the import cleanup of generated OpenAPI code now use the TypeScript 7 API, so `typescript` is now a regular dependency of this package rather than a peer dependency, and it keeps working in projects that still use an older TypeScript version. Also updated `@microsoft/api-extractor` for compatibility with declarations emitted by TypeScript 7, and updated `knip` to version 6, which may change the contents of generated knip reports.
