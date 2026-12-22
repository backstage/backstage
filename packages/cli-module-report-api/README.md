# @backstage/cli-module-report-api

CLI module that provides API, CLI and SQL report generation commands for the Backstage repo tools CLI.

## Commands

| Command                  | Description                                             |
| :----------------------- | :------------------------------------------------------ |
| `api-reports [paths...]` | Generate API, CLI and SQL reports for selected packages |

## CLI reports

CLI reports discover commands through `--help`. For packages with the
`cli-module` role and a single string `bin`, the reporter loads the default
export directly. Backstage CLIs can reuse those modules' help pages when
you include both the CLI and its modules in the same report run.

Set `BACKSTAGE_CLI_REPORTS_GENERIC=1` to always use the binary, for example
if its wrapper customizes the commands.

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
