---
'@backstage/backend-test-utils': patch
'@backstage/cli-module-build': patch
---

Embedded PostgreSQL now works on Linux when your package manager blocks install scripts. This requires `embedded-postgres` `18.6.0-beta.19` or later, or the matching release for another PostgreSQL version. The missing library links are created in `node_modules` the first time the database starts.
