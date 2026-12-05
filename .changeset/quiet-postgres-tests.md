---
'@backstage/backend-test-utils': minor
---

PostgreSQL test IDs such as `POSTGRES_18` now use a matching installation of `embedded-postgres` or a versioned npm alias such as `embedded-postgres-18` when running as a non-root user with VM modules enabled. Configured connection strings take precedence, and Docker remains the fallback for other versions.
