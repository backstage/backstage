---
'@backstage/backend-test-utils': minor
---

Installing `embedded-postgres` in the test package or workspace replaces the SQLite-only default with embedded PostgreSQL for non-root runs with VM modules enabled. Docker-enabled and externally configured test matrices retain their existing database coverage. Use `POSTGRES_EMBEDDED` to follow the installed version or select additional versions through npm aliases such as `embedded-postgres-16` and the corresponding `POSTGRES_EMBEDDED_16` ID.
