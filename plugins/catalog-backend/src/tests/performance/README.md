# Catalog Performance Tests

These are regular jest tests, but they are only enabled when the
`PERFORMANCE_TEST` environment variable is set. You can also set the
`PERFORMANCE_TRACE` environment variable to get additional trace output while
the tests run.

## Processing claims

Run the claim benchmark from the repository root using disposable test databases:

```sh
CI=1 PERFORMANCE_TEST=1 PERFORMANCE_TRACE=1 yarn test plugins/catalog-backend/src/tests/performance/getProcessableEntitiesPerformance.test.ts --runInBand
```

Use `-t SQLITE_3` or `-t POSTGRES_18` to isolate one database. Compare claims
per second before and after the change for batches of 2, 5, and 10 on the
same database engine. Use the processing engine's transaction wrapper in both
versions, including on SQLite. The zero refresh interval allows repeated claims,
so 10,000 claims need not represent 10,000 distinct entities.

The due-row selection adds `processing_revision` (`BIGINT NOT NULL DEFAULT 0`)
to the existing columns. The same update that advances `next_update_at`
increments the revision atomically, using `whereInArray` on `entity_id`
instead of `entity_ref`. The claim returns the new `processingRevision` as a
string. On PostgreSQL, check that the due-row lookup still uses the
`next_update_at` index and the update probes `refresh_state_pkey` with
`entity_id = ANY(...::text[])`, without an extra query per batch.

### Processing revision comparison (2026-12-27)

Median claims per second over three interleaved local runs per version, with
10,000 rows and 3 KiB of input per row. These are claim rates, not end-to-end
processing rates. The baseline is `bf7fd3306ce2` with the same transaction
wrapper as the candidate.

| Engine        | Batch | Before | With revisions |
| ------------- | ----: | -----: | -------------: |
| PostgreSQL 18 |     2 |  1,736 |          1,749 |
| PostgreSQL 18 |     5 |  4,243 |          4,195 |
| PostgreSQL 18 |    10 |  7,746 |          7,698 |
| SQLite        |     2 | 18,832 |         17,794 |
| SQLite        |     5 | 38,610 |         37,313 |
| SQLite        |    10 | 58,824 |         58,480 |

PostgreSQL throughput stayed within 1.2% of the baseline. SQLite throughput
was 0.6–5.5% lower, with the largest difference at batch size 2. On a separate
500,000-row PostgreSQL table, a ten-row claim used the due-time index and the
primary key as described above.
