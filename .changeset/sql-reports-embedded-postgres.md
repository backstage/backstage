---
'@backstage/cli-module-report-api': minor
---

SQL reports now run migrations in parallel using PostgreSQL. If you use `--sql-reports`, install `embedded-postgres` as a dev dependency at the project root. Pin the dependency to choose the PostgreSQL version used for your reports.
