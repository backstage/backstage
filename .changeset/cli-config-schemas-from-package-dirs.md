---
'@backstage/cli-module-build': patch
'@backstage/cli-module-config': patch
---

Fixed commands that use the configuration schema, such as `config:check` and frontend builds, ignoring the schemas of the packages in your project when those can't be resolved by name, for example with pnpm and `hoist: false`.
