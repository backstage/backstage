---
'@backstage/cli-module-build': patch
---

Embedded PostgreSQL is now supported for local development. The CLI generates a password for each session unless you set `backend.database.connection.password` in your app configuration file.
