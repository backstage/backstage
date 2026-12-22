# @backstage/cli-module-report-api

CLI module that provides API, CLI and SQL report generation commands for the Backstage repo tools CLI.

## Commands

| Command                  | Description                                             |
| :----------------------- | :------------------------------------------------------ |
| `api-reports [paths...]` | Generate API, CLI and SQL reports for selected packages |

## CLI reports

For packages with the `cli-module` role and a single string `bin`, the reporter
loads the default CLI module export in a child process to collect help pages.
Other CLIs and conditional commands use the binary's `--help` output.
Set `BACKSTAGE_CLI_REPORTS_GENERIC=1` to always use the binary, for example
if its wrapper customizes the commands.

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
