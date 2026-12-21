---
'@backstage/cli-module-report-api': patch
---

Added a CLI module that provides the `api-reports` command for generating API, CLI and SQL reports.

TypeScript reports now read source files directly and include referenced local types and inline imports. Regenerate and review your reports once. Remove `--tsc` and `--omit-messages` (`-o`) from existing scripts and run TypeDoc separately instead of using `--docs`.
