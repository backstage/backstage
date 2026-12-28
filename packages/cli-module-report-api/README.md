# @backstage/cli-module-report-api

CLI module that provides API, CLI and SQL report generation commands for the Backstage repo tools CLI.

## SQL report prerequisites

To generate SQL reports with `--sql-reports`, install `embedded-postgres`
as a dev dependency at the project root. Choose the PostgreSQL version by
pinning that dependency. The command starts one temporary server and runs
each migration target in a separate database.

## Commands

| Command                  | Description                                             |
| :----------------------- | :------------------------------------------------------ |
| `api-reports [paths...]` | Generate API, CLI and SQL reports for selected packages |

When generating multiple report types, the command runs them concurrently.
If one fails, it waits for the others to finish before exiting.

## CLI reports

CLI reports discover commands and options recursively through `--help`.
For packages with the `cli-module` role and a single string `bin`, the reporter
loads the default export and runs `--help` on a shared worker thread.
Other CLIs and modules that fail to load use the package binary.

Set `BACKSTAGE_CLI_REPORTS_GENERIC=1` to always use the binary, for example
if its wrapper customizes the commands.

## TypeScript reports

Run `yarn backstage-repo-tools api-reports packages/config` from the repository root to update one package, or add `--ci` to check the report without writing changes.

The command emits declarations in memory with its own TypeScript compiler.
No prior build is needed. External types are qualified inline, for example
`import('@backstage/config').Config`, so reviewers can see the origin of a
type in the signature diff. The Markdown uses this notation throughout,
including in `extends` and `implements` clauses. Use the package's declaration
files for type checking.

Each entry point gets a `report.api.md` or `report-<name>.api.md` file.
Referenced local types appear even when the entry point doesn't export them.
A missing export triggers a warning only when an exported declaration
references it directly. Mark an intentionally private helper with `@ignore`
to suppress its warning while keeping its signature visible. Missing release
tags also trigger warnings. Use `--validate-release-tags` to reject incompatible
release tags.

Warnings fail generation unless you list the affected packages with
`--allow-warnings` (comma-separated paths or glob patterns) or use
`--allow-all-warnings`.

If your scripts previously used API Extractor, remove `--tsc` and
`--omit-messages` (`-o`). Run type checking separately if needed.
Replace `--docs` with a separate TypeDoc command.

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
