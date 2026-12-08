---
'@backstage/backend-test-utils': minor
---

PostgreSQL test IDs such as `POSTGRES_18` now use a matching installation of `embedded-postgres` or a versioned npm alias such as `embedded-postgres-18`. Configured connection strings take precedence, and Docker remains the fallback for other versions. When tests run as root, the embedded server runs as an existing unprivileged user.

Embedded PostgreSQL test servers now use bounded process-tree cleanup so database processes are also collected if initialization stalls or the database worker crashes.
