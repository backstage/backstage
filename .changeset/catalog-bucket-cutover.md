---
'@backstage/plugin-catalog-backend': major
---

**BREAKING**: The catalog now processes a separate candidate for each source of an entity reference and publishes only one winner. The source is the exact, case-sensitive provider name or the specific parent candidate that emitted the child, not the parent's reference or the `locationKey`.

Among successfully processed candidates, those with a non-empty location key take priority. The current winner stays published if it still qualifies. Otherwise, the earliest successfully processed candidate at the highest priority wins. If the winner is removed, the catalog can publish a processed fallback without another import. `metadata.uid` changes when the winner changes.

The catalog no longer emits `experimental.catalog.conflict` events. Instead, check the winner's `status.items` for a `backstage.io/catalog-processing` warning that counts the other candidates.

A retained orphan remains eligible and can continue to win. Only the original parent candidate can reclaim an orphaned child. Other sources supply independent candidates, even with the same location key.

The catalog rejects a processing result if a processor changes the entity reference, including during post-processing. Custom processors must preserve the reference throughout processing.

During processing, the catalog skips individual child emissions that would create a cycle or exceed the depth limit. It logs a warning and keeps the parent's valid output and other children.

On PostgreSQL, the catalog serializes full and delta mutations from the same provider. Providers must still submit changes in order because the catalog cannot determine which snapshot is newer.

**Before upgrading**

The migration preserves existing `metadata.uid` values. If several sources are recorded for one entity, the migration keeps the existing definition and its descendants under one source. It prefers a direct provider, then the source with the highest reference row ID. This is a best-effort choice because the old catalog did not store a separate definition for each source.

The migration logs a warning and schedules other parent entities for reprocessing so they can emit their own candidates. If the warning reports additional provider assertions, replay those providers' data after upgrading. Providers that send only deltas may otherwise never reassert unchanged entities.

The migration rejects invalid source references, cycles in the selected source hierarchy, and entities with more than 32 ancestors. Entities without a recorded source become orphans and follow `catalog.orphanStrategy`.

SQLite requires version 3.53 or later. Check `SELECT sqlite_version()` using the same driver as your backend. If necessary, update the driver to a release that bundles a compatible version, such as `better-sqlite3` 12.10.0 or 13.2.0.

Schedule a maintenance window instead of a rolling upgrade. For large catalogs, rehearse the migration and restore on an isolated copy of the database to estimate downtime and peak disk usage. PostgreSQL rewrites every row in `refresh_state`. Allow space for both old and new row versions, indexes, and write-ahead logs.

The upgrade makes all outstanding stitch requests eligible for immediate processing, including those waiting for a retry. Older writers cannot safely share the upgraded queue.

**Deployment sequence**

1. Pause traffic, scheduled jobs, and autoscaling. Scale all Backstage pods to zero and wait for them to stop. In a split deployment, you can leave pods running only if they neither write to the catalog database nor run its migrations. Stop all catalog writers, including ingestion, processing, and stitching workers. `catalog.readonly` alone does not stop writes.
2. Take a consistent backup of the catalog database and verify that you can restore it.
3. Start **one** upgraded catalog writer with migrations enabled and its usual providers configured. Allow enough time for the migration in database statement timeouts, startup probes, and deployment deadlines. Keep other writers stopped.
4. Confirm that migrations completed and the writer is healthy. Check representative entities and their `metadata.uid` values. Then scale up the remaining pods on the new version and resume jobs, traffic, and autoscaling.

On PostgreSQL, the migration updates planner statistics. After the upgrade, check that PostgreSQL's automatic vacuum process is keeping up with dead rows in `refresh_state`. You can resume traffic without running `VACUUM` manually.

**Recovery**

If migration fails, keep other writers stopped. PostgreSQL commits the ownership migration in stages. Correct the cause and restart the upgraded writer to resume from the last completed stage. On MySQL, a failed schema change can leave a stage partially applied. Restore the backup before retrying in that case.

To roll back, stop all catalog pods and restore the pre-upgrade backup **before** starting the previous version. Do not roll back the application alone. Restoring the backup discards writes made after it was taken.
