---
'@backstage/create-app': patch
---

Run `yarn start` in a newly created app to develop against PostgreSQL. Backend reloads keep your data for the session. To keep data between sessions or deploy the app, [configure a persistent PostgreSQL server](https://backstage.io/docs/getting-started/config/database/).

To adopt the new development default in an existing app, run `yarn add --dev --exact embedded-postgres@18.3.0-beta.17` at the workspace root. In your local development configuration file, set `backend.database.client` to `embedded-postgres` and replace the SQLite connection with `connection: {}`. This starts a fresh database.
