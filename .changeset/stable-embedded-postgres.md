---
'@backstage/cli-module-build': patch
'@backstage/backend-defaults': patch
---

Embedded PostgreSQL is now supported for local development. Set `backend.database.client` to `embedded-postgres` to use the default connection settings.
