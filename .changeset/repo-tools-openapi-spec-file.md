---
'@backstage/repo-tools': patch
---

Generated OpenAPI server code now keeps the schema in a standalone `generated/spec.ts` file that is re-exported from `generated/router.ts`, so the public exports are unchanged. This lets `repo schema openapi validate` load the schema on Node.js versions with native TypeScript support, without needing `NODE_OPTIONS` or the Backstage transform. Re-run `package schema openapi generate` in your packages to pick up the new layout.
