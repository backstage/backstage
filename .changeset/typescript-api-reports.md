---
'@backstage/cli-module-report-api': minor
---

The `api-reports` command now reads source files directly using its own TypeScript 7.1 compiler. Regenerate and review your reports once to account for the new format, which includes referenced local types and inline imports.

**BREAKING** The `api-reports` command now rejects `--docs` and `--omit-messages` (`-o`). The `--tsc` flag now prints a warning and no longer runs type checking.

- Remove `--tsc` and run type checking separately.
- Remove `--omit-messages` (`-o`). API Extractor message codes no longer apply. Use `--allow-warnings` to allow warnings for specific packages.
- Replace `--docs` with a separate TypeDoc command.
