---
'@backstage/eslint-plugin': minor
---

Added the `no-unknown-bui-tokens` rule, which reports `--bui-*` tokens that the installed version of `@backstage/ui` doesn't define. It's part of the recommended configuration as an error. The `no-deprecated-bui-tokens` rule still only warns. Both rules now also check the CSS files that your code imports.
