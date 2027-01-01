---
'@backstage/plugin-catalog-backend': major
---

**BREAKING**: The catalog now tracks ownership directly on each entity. The database upgrade requires a backup, a pause in catalog writes and additional startup time. It rejects cycles and entities with multiple distinct sources. SQLite requires version 3.53 or newer. See [Upgrading catalog ownership storage](https://backstage.io/docs/features/software-catalog/configuration/#upgrading-catalog-ownership-storage) before deploying.
