# @backstage/cli-module-report-api

CLI module that provides API, CLI and SQL report generation commands for the Backstage repo tools CLI.

## Commands

| Command                  | Description                                             |
| :----------------------- | :------------------------------------------------------ |
| `api-reports [paths...]` | Generate API, CLI and SQL reports for selected packages |

## CLI reports

CLI reports discover commands through `--help`. Compatible Backstage CLIs
can return multiple help pages in one process. Set
`BACKSTAGE_CLI_REPORTS_GENERIC=1` to run a fresh process for each page.

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
