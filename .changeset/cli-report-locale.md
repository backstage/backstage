---
'@backstage/cli-module-report-api': patch
---

CLI reports now request English `--help` output so localized headings no longer cause report generation to fail.

CLI command paths and SQL identifiers now use English sort order so reports stay consistent across locales.
