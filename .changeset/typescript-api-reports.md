---
'@backstage/cli-module-report-api': minor
'@backstage/repo-tools': minor
---

The `api-reports` command now reads source files directly using its own TypeScript 7.1 compiler. Regenerate and review your reports once to account for the new format, which includes referenced local types and inline imports.

Update scripts that use these options:

- Remove `--tsc` and run type checking separately.
- Remove `--omit-messages` (`-o`). API Extractor message codes no longer apply. Use `--allow-warnings` to allow warnings for specific packages.
- Replace `--docs` with a separate TypeDoc command.
