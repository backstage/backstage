# @backstage/cli-module-report-api

## 0.1.0-next.2

### Patch Changes

- cef8245: CLI reports now request English `--help` output so localized headings no longer cause report generation to fail.

  CLI command paths and SQL identifiers now use English sort order so reports stay consistent across locales.

## 0.1.0-next.1

### Minor Changes

- 46a4c74: SQL reports now run migrations in parallel using PostgreSQL. If you use `--sql-reports`, install `embedded-postgres` as a dev dependency at the project root. Pin the dependency to choose the PostgreSQL version used for your reports.
- ea551c4: The `api-reports` command now reads source files directly using its own TypeScript 7.1 compiler. Regenerate and review your reports once to account for the new format, which includes referenced local types and inline imports.

  **BREAKING** The `api-reports` command now rejects `--docs` and `--omit-messages` (`-o`). The `--tsc` flag now prints a warning and no longer runs type checking.

  - Remove `--tsc` and run type checking separately.
  - Remove `--omit-messages` (`-o`). API Extractor message codes no longer apply. Use `--allow-warnings` to allow warnings for specific packages.
  - Replace `--docs` with a separate TypeDoc command.

### Patch Changes

- 6f7a494: CLI reports now load standalone CLI modules directly to collect help pages on a shared worker thread.
- 834d041: Fixed an issue where `api-reports` could skip unrelated packages in workspaces containing inline packages or packages without a Backstage role.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/cli-common@0.4.1-next.1

## 0.0.1-next.0

### Patch Changes

- d0cd19e: Added a CLI module that provides the `api-reports` command for generating API, CLI and SQL reports.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0
