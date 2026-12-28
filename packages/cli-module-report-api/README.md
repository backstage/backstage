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

## CLI reports

CLI reports discover commands and options recursively through `--help`.
For packages with the `cli-module` role and a single string `bin`, the reporter
loads the default export and runs `--help` on a shared worker thread.
Other CLIs and modules that fail to load use the package binary.

Set `BACKSTAGE_CLI_REPORTS_GENERIC=1` to always use the binary, for example
if its wrapper customizes the commands.

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
