---
'@backstage/repo-tools': patch
---

The type-deps check reported installed ESM-only dependencies as missing, because `require.resolve` cannot see packages whose exports expose no `require` or `default` condition. The check now falls back to TypeScript's own module resolution and accepts a dependency only when it resolves to type declarations inside the repository. Declarations are also collected through the TypeScript parser instead of line-based matching, so re-exports and `import()` type references are now checked; packages relying on those forms may see new errors for type dependencies that were previously missed. The `typescript` peer dependency range is now `>=5.0.0`.
