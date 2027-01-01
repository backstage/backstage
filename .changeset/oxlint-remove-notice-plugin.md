---
'@backstage/cli-module-oxlint': minor
---

**BREAKING**: The Oxlint configuration factory no longer loads `eslint-plugin-notice`, which is unmaintained. If you enabled `notice/notice`, use `backstage/require-copyright-header` instead, and set its `header` option to the full header comment, with `{{year}}` as the year.
