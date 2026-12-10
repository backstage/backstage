---
'@backstage/repo-tools': patch
---

The `knip-reports` command no longer reports `@backstage/eslint-plugin`, `@typescript-eslint/eslint-plugin`, `eslint-plugin-import`, `eslint-plugin-jest`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react`, `eslint-plugin-react-hooks` and `eslint-plugin-unused-imports` as unused dependencies. The ESLint configuration of `@backstage/cli` loads these plugins in a way that knip can't detect.
