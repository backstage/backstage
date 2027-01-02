# Publication generations

This is internal publication bookkeeping, not a change-feed API. Existing rows
remain null until a changed publication. Deletions are tracked as tombstones
(see below). On PostgreSQL, writes from older instances during a rolling upgrade
get generations too; on MySQL and SQLite they are untracked. See [upgrade guidance](https://github.com/backstage/backstage/blob/master/plugins/catalog-backend/README.md#upgrading-large-installations).

The existing hash check skips unchanged output in ordinary operation. Overlapping
attempts may still publish identical content with distinct generations. Consumers
must tolerate repeated content and gaps: rows retain only their latest generation,
and intermediate publications or deleted rows are not retained as history.

## Final rows, slots and tombstones

A final entity row is a slot for its entity ref. Its `entity_id` starts out
equal to the first candidate's `refresh_state.entity_id`, but it is kept when
the entity is deleted and created again. The published `metadata.uid` always
comes from the current candidate. Join on `entity_ref` to find all candidates, not on the slot ID. To find
only the published candidate, use the winner ID described below.

An entity exists if and only if its final row exists and `final_entity` is not
null. `deleted_at` is informational.

`winner_candidate_id` records which candidate's body is published, and every
publication sets it. Tombstones clear it. A live row where it is null was last
written by older code, which never reuses a slot, so its winner is the row's own
`entity_id`. Read the winner as `COALESCE(winner_candidate_id, entity_id)` on
live rows. There is no foreign key, so the value can briefly point at a deleted
candidate until the deletion's stitch runs.

The stitcher selects one winner from the candidates with accepted output.
Writers don't reject competing sources or transfer ownership when the winner
changes. See [Catalog ownership, processing, and publication](../../README.md)
for the election rules and why the slot ID and candidate UID are separate.

A permanent integrity sweep runs every 10 minutes as one anti-join over all
final rows, and requests a stitch for each live row whose winner no longer
exists and that has no pending stitch. The query has no limit on purpose: with
one, the planner expects many matches and picks a nested loop that is far slower
than the hash anti-join. A run is expected to find nothing; a finding is logged
as a warning. During a rolling upgrade it repairs
deletions whose stitch request an older stitcher consumed without clearing the
row.

Provider removal and orphan cleanup also request stitches for surviving
sources of relations emitted by a deleted entity. The originator owns the
relation and need not be either endpoint.

A trigger on `refresh_state` deletions requests a stitch for every deleted ref,
using the same ticket contract as application code. PostgreSQL uses one
statement-level trigger per deletion; MySQL and SQLite only have row-level
triggers, which cost more for wide deletions but also request a stitch. When the stitcher finds no eligible candidate for a live slot, it clears the
body, deletes the search rows and assigns a generation in one publication.
Re-creation revives the same slot. The hash is the plain content hash while the
slot and candidate IDs match; otherwise the candidate ID is folded in, so that
identical content from a new candidate still publishes its new UID.

## Claims and retry delays

The deadline determines when a worker can claim a reference. A claim assigns
a fresh ticket and lease and clears `pending`. A new request sets `pending`
without replacing the ticket. Repeated requests coalesce. The worker can no
longer publish, but it can still wake the pending work if its ticket and lease
match. If it crashes, the deadline makes the work eligible again.

On PostgreSQL, a new request or deletion makes a failed stitch eligible
immediately without postponing overdue work. Other databases preserve the
deadline even after a failure. A new request resets the failure count.

## Transaction and lock order

Final entity, search entries, and generation commit together. The singleton
counter uses a transaction, not a sequence: the next allocator waits for commit
or rollback, and rollback restores both publication and counter. Decimal strings
preserve bigint precision in JavaScript.

Publication checks the ticket early to skip obsolete work, but does not lock
the candidate or queue while writing the final entity and synchronizing search.
It takes queue locks for the published ref and affected peers together in
reference order. Locking each publisher's own row first could deadlock two
publishers that request each other's refs. Producers must not skip locked
rows: the transaction holding the lock might consume the request or roll back.

Publication consumes the queue row only if the ref, ticket, and captured lease
still match and `pending` is false. If a new request or reclaim won the race,
the whole publication rolls back, including peer requests. Otherwise a
concurrent request waits for commit and queues new work. This also applies to
tombstones.

On PostgreSQL, a deferred constraint trigger on `final_entities` then
allocates the generation inside `COMMIT`: it runs after all other work in the
transaction, so the counter lock is taken last and held only for the commit
itself, with no round trip to the client. PostgreSQL makes a transaction visible
before releasing its locks, so a later allocation cannot commit first. The
trigger fires whenever the entity body is written, including when a tombstone
clears it and when older instances write during a rolling upgrade. SQLite and MySQL allocate in
application code as the last statements before commit. Never acquire queue or
unrelated entity locks after the counter lock.
Only attempts that did not publish settle separately. Publication requires a
root connection so that returning from the transaction releases its locks.

## Performance validation

The planned future lookup is a bounded generation-range scan returning refs from
the partial covering index, with final bodies fetched separately. Verify that
plan and existing entity reads under realistic churn and statistics; an included
column does not guarantee an index-only scan.

Measure counter waits, changed-publication throughput, transaction duration,
index writes, WAL, and dead tuples before rollout. The counter serializes each
publication's final update and commit, and the second row version changes an
indexed column, preventing a HOT update. Ticket consumption and generation assignment
should remain single-row primary-key index probes.
