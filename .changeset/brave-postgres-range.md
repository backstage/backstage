---
'@backstage/backend-test-utils': minor
---

`TestDatabases` now accepts the `POSTGRES` ID, which stands for the newest and the oldest PostgreSQL versions that Backstage supports, currently `POSTGRES_18` and `POSTGRES_14`. Use it in `create` or `setDefaults` to keep testing the supported range as it moves with Backstage upgrades. The new `TestDatabaseSelector` type describes the accepted values.
