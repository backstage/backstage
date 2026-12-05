---
'@backstage/repo-tools': patch
---

The `knip-reports` command no longer reports `@backstage/eslint-plugin`, `eslint-plugin-import`, `eslint-plugin-jest` and `eslint-plugin-unused-imports` as unused dependencies. The ESLint configuration of `@backstage/cli` loads these plugins in a way that knip can't detect.
