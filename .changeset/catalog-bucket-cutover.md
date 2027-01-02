---
'@backstage/plugin-catalog-backend': major
---

**BREAKING**: Multiple sources can now supply the same entity reference. The catalog publishes one definition at a time. If the winner disappears, another processed definition can take over without a new import. Changing winners changes `metadata.uid`. See [Life of an Entity](https://backstage.io/docs/features/software-catalog/life-of-an-entity/) for selection and orphaning rules.

Custom processors must preserve the entity reference throughout processing. Replace subscriptions to `experimental.catalog.conflict` with checks for conflict warnings in the published entity's `status.items`.

**Upgrade during a maintenance window. Rolling upgrades are not supported.** If you use `@backstage/plugin-catalog-backend-module-unprocessed`, upgrade it alongside the catalog backend. Direct database deletions no longer trigger catalog updates. SQLite requires 3.53 or later. Rehearse migration and restore to estimate downtime and disk space. Invalid source references, cycles, or more than 32 ancestors can block migration. Entities without a recorded source become orphans and follow `catalog.orphanStrategy`.

1. Stop all catalog writers and jobs. `catalog.readonly` alone is insufficient. Take a restorable database backup.
2. Start one upgraded writer with migrations enabled. Verify catalog health before restarting the remaining writers on the new version.
3. If the migration warns about additional provider assertions, replay those providers' data. The old catalog stored only one definition per reference.

For rollback, stop all writers and restore the backup **before** restarting the previous version. Also restore before retrying a partially applied MySQL schema change.
