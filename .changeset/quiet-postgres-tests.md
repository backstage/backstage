---
'@backstage/backend-test-utils': minor
---

PostgreSQL test IDs such as `POSTGRES_18` now use a matching installation of `embedded-postgres` or a versioned npm alias such as `embedded-postgres-18`. Configured connection strings take precedence, and Docker remains the fallback for other versions. When tests run as root, the embedded server runs as an existing unprivileged user. If an installed `embedded-postgres` has a different major version than a requested ID and Docker is disabled, that ID is skipped with a warning that explains how to install a matching version.

Test teardown waits for embedded PostgreSQL to stop and for its temporary directory to be removed. If the test process exits unexpectedly, a detached helper finishes that cleanup in the background.
