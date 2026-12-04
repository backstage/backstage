---
'@backstage/backend-test-utils': minor
---

Database tests now default to embedded PostgreSQL when running as a non-root user with VM modules enabled and the test package or workspace has `embedded-postgres` installed. Use `POSTGRES_EMBEDDED` to follow the installed version or select additional versions through npm aliases such as `embedded-postgres-16` and the corresponding `POSTGRES_EMBEDDED_16` ID.
