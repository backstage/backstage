---
'@backstage/cli': patch
'@backstage/cli-module-actions': patch
---

Move the ambient module declarations for build dependencies that ship without type declarations (such as `react-dev-utils`, `postcss-import`, and `marked-terminal`) from `@backstage/cli` and `@backstage/cli-module-actions` sources into the `@backstage/cli/asset-types` declaration file, which is now included through the shared TypeScript base config in `@backstage/cli/config/tsconfig.json`. This makes the declarations available to every TypeScript program extending that config, instead of only the programs that happen to include the CLI package sources. It also removes declarations for dependencies that are no longer used.
