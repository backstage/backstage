---
'@backstage/create-app': patch
---

New apps now use ephemeral PostgreSQL instead of SQLite for local development.

To switch an existing app, run `yarn add --dev embedded-postgres` at the workspace root. In your development config, set `backend.database.client` to `embedded-postgres` and replace the SQLite connection with `connection: {}`.
