# Catalog Query Performance Battery

Each scenario describes a user-facing action, the catalog method that
serves it, and what a healthy query plan looks like. The goal is to
detect performance regressions when database queries, indexes, or
schema change.

## How to run

**Preferred method**: Instantiate `DefaultEntitiesCatalog` (or call the
REST endpoints) with the parameters shown for each scenario, prefixed
with `EXPLAIN (ANALYZE, BUFFERS)` on the database side (e.g., via knex
debug logging or a database proxy that captures plans). This tests the
actual query the code produces.

**Alternative**: Run the reference SQL directly against a
production-scale replica using `psql`. The SQL is a snapshot of what the
code produced at the time of writing — verify it still matches before
drawing conclusions.

Record execution time, plan shape, and buffer usage in `baseline.md`. Keep one
readable representative full plan per scenario in `plans.md` and the exact
machine-diffable final-run output in `plans.json`.

**Run request scenarios with and without permissions.** The plans of a
request with and without a conditional permission filter are very different.
Scenarios 1-14 and 20 have `_nop` (as written) and `_perm` variants (the same
request with the `<permission>` predicate from scenarios 15-19 combined with
its filter using `$all`), except scenarios 8, 9 and 11, which only have a
`_nop` variant. Scenarios 22-26 are background operations; use only the
read-only SQL below, without permissions or claim lists. Scenario 27 also
measures only target selection, without permissions or claim lists.

**Use several claim lists.** Long `$in` lists are matched differently from
short ones, so measure the `_perm` variants with at least 3, 10 and 40 claims,
and a list of 100 or more that includes a single claim owning a large share
of the catalog.

**Capture the generated SQL for long lists.** On PostgreSQL, a long `$in` list
on a field other than `kind`, `metadata.namespace`, `spec.type` and
`spec.lifecycle` can be compiled as a set of entity IDs, either joined or
hashed, instead of the per-row `EXISTS (... = ANY(:claims))` shown in the
reference SQL. A list that is a direct condition of the filter is a set from
10 values. A list inside an `$any` or a `$not`, like the claims in the
permission predicate, is a set only from 100 values and not on a page of up
to 100 entities. A list that stays per row is matched against a hash of the
list, as `(value || '') = ANY(:claims)` in a probe with `OFFSET 0`, from 100
values, and on pages of up to 100 entities from 10 values. See
`src/service/request/longInLists.ts` for the details.
For any variant with 10 or more claims, capture the SQL that the method call
actually generates (for example with knex query logging) and measure that
instead.

For a faster run that relies on documented assumptions, see the
[slim profile](./slim-profile.md). It must not be used without checking those
assumptions first.

---

## 1. Paginated entity list (kind=component, ordered by name)

**User action**: Opening the default catalog table view.

**Method call**:

```ts
catalog.queryEntities({
  filter: { kind: 'component' },
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  limit: 20,
  credentials,
});
```

**Reference SQL**:

```sql
SELECT final_entities.entity_id, final_entities.final_entity, search.value
FROM search
INNER JOIN final_entities ON final_entities.entity_id = search.entity_id
WHERE search.key = 'metadata.name'
  AND search.value IS NOT NULL
  AND final_entities.final_entity IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'kind' AND s.value = 'component'
  )
ORDER BY search.value ASC, final_entities.entity_id ASC
LIMIT 21;
```

**Healthy plan**: Index Scan on `search_key_value_entity_idx` driving
the query in sort order, LIMIT short-circuit after 21 rows. Execution
time <50ms on a production-scale catalog.

**Anti-patterns**:

- Materialized CTE (means the query shape forced full-set evaluation)
- Sort node above a Seq Scan (means the index isn't providing order)
- Execution time >50ms

---

## 2. Count query (kind=component)

**User action**: The `totalItems` count shown in the catalog table
footer.

**Method call**:

```ts
catalog.queryEntities({
  filter: { kind: 'component' },
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  limit: 20,
  credentials,
});
// The count is the totalItems field in the response.
```

**Reference SQL** (the count portion, run in parallel with the list):

```sql
SELECT count(*) AS count
FROM search
INNER JOIN final_entities ON final_entities.entity_id = search.entity_id
WHERE search.key = 'metadata.name'
  AND search.value IS NOT NULL
  AND final_entities.final_entity IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'kind' AND s.value = 'component'
  );
```

**Healthy plan**: Index-backed lookups on `search`; a parallel hash join with a
Sequential Scan on `final_entities` is also healthy for a large result set.
This is inherently expensive because the execution time is the floor for any
query that needs the count.

**Anti-patterns**:

- Seq Scan on `search` (missing index)
- Execution time growing super-linearly with entity count

---

## 3. Paginated entity list (no filter, LIMIT 21)

**User action**: The "show everything" view with no filters applied.
Worst case for pagination — LIMIT short-circuit is critical.

**Method call**:

```ts
catalog.queryEntities({
  limit: 20,
  credentials,
});
```

**Reference SQL**:

```sql
SELECT final_entities.entity_id, final_entities.final_entity
FROM final_entities
WHERE final_entities.final_entity IS NOT NULL
ORDER BY final_entities.entity_ref ASC
LIMIT 21;
```

**Healthy plan**: Index Scan on `final_entities_entity_ref_uniq`.
Execution time <1ms.

**Anti-patterns**:

- Sort node (means the index isn't providing order)
- Seq Scan on `final_entities`

---

## 4. Facets query (kind=template, facet=spec.type)

**User action**: Sidebar facet counts for a small result set.

**Method call**:

```ts
catalog.facets({
  filter: { kind: 'template' },
  facets: ['spec.type'],
  credentials,
});
```

**Reference SQL**:

```sql
SELECT search.key AS facet, search.original_value AS value, count(*) AS count
FROM search
INNER JOIN (
  SELECT final_entities.entity_id
  FROM final_entities
  WHERE final_entities.final_entity IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM search AS s
      WHERE s.entity_id = final_entities.entity_id
        AND s.key = 'kind' AND s.value = 'template'
    )
) AS filtered_entities ON search.entity_id = filtered_entities.entity_id
WHERE search.key IN ('spec.type')
  AND search.original_value IS NOT NULL
GROUP BY search.key, search.original_value
ORDER BY search.key, search.original_value;
```

**Healthy plan**: Uses `search_facets_covering_idx` or
`search_key_value_entity_idx` for the facet aggregation. The filtered
entity subquery uses index-backed EXISTS.

**Anti-patterns**:

- Seq Scan on `search` for the outer query
- Hash Join instead of Nested Loop for small result sets

---

## 5. Facets query (kind=component, facet=spec.type) — large result set

**User action**: Same as above but with a large filtered set (~tens of
thousands of components). Tests whether the plan stays efficient at
scale.

**Method call**:

```ts
catalog.facets({
  filter: { kind: 'component' },
  facets: ['spec.type'],
  credentials,
});
```

**Reference SQL**: Same as scenario 4 but with `kind = 'component'`
instead of `'template'`.

**Healthy plan**: Similar to scenario 4 but may use Hash Join for the
larger filtered set. Execution time proportional to the number of
matching entities.

**Anti-patterns**:

- Seq Scan on the `search` table (outer or inner)
- Temp file spills (check Buffers: temp)

---

## 6. Entity by ref lookup

**User action**: Viewing a single entity page by name.

**Method call**:

```ts
catalog.entitiesBatch({
  entityRefs: ['component:default/my-service'],
  credentials,
});
```

**Reference SQL**:

```sql
SELECT final_entities.final_entity
FROM final_entities
WHERE final_entities.entity_ref = 'component:default/my-service';
```

**Healthy plan**: Index Scan on `final_entities_entity_ref_uniq`.
Execution time <1ms.

**Anti-patterns**:

- Seq Scan (catastrophic — means the unique index is missing)

---

## 7. Full-text filter (LIKE '%player%', kind=component)

**User action**: Typing in the search box on the catalog table. The leading
wildcard prevents an index seek for the term, but an ordered scan can still
short-circuit after finding enough matches for the requested page.

**Method call**:

```ts
catalog.queryEntities({
  filter: { kind: 'component' },
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  fullTextFilter: { term: 'player' },
  limit: 20,
  credentials,
});
```

**Reference SQL**:

```sql
SELECT final_entities.entity_id, final_entities.final_entity, search.value
FROM search
INNER JOIN final_entities ON final_entities.entity_id = search.entity_id
WHERE search.key = 'metadata.name'
  AND search.value IS NOT NULL
  AND final_entities.final_entity IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'kind' AND s.value = 'component'
  )
  AND search.value LIKE '%player%'
ORDER BY search.value ASC, final_entities.entity_id ASC
LIMIT 21;
```

**Healthy plan**: Ordered Index Scan on `search_key_value_entity_idx` for
`key = 'metadata.name'`, with the LIKE applied as a filter and LIMIT
short-circuiting after enough matches. The LIKE cannot perform an index seek
because of the leading wildcard, but the rest of the query should be
index-driven.

**Anti-patterns**:

- Seq Scan on `search` (the LIKE should be a filter on an index scan,
  not a seq scan trigger)

---

## 8. Relations traversal (entity ancestry)

**User action**: The `/entities/by-name/.../ancestry` endpoint.

**Method call**:

```ts
catalog.entityAncestry('component:default/my-service', { credentials });
```

**Reference SQL** (one step of the iterative traversal):

```sql
SELECT parent.entity_id, parent.entity_ref, slot.final_entity
FROM refresh_state AS child
JOIN refresh_state AS parent ON parent.entity_id = child.source_key
JOIN final_entities AS slot ON slot.entity_ref = parent.entity_ref
WHERE child.entity_id = :'candidate_id'
  AND child.source_type = 'entity'
  AND child.orphan = FALSE
  AND slot.final_entity IS NOT NULL
  AND COALESCE(slot.winner_candidate_id, slot.entity_id) = parent.entity_id;
```

Bind `candidate_id` to `COALESCE(winner_candidate_id, entity_id)` from the
root's published row, then to the parent ID returned by each step. Choose a
root with a published parent to exercise all three lookups.

**Healthy plan**: Primary key probes for child and parent, then a unique
`final_entities.entity_ref` lookup to verify the published winner.

**Anti-patterns**:

- Sequential scans of `refresh_state` or `final_entities`

---

## 9. Stitching: candidate election and visible relations

Measure the two independent reads for a single-candidate ref and a ref
claimed by several sources. Include a case where the live winner changes.

```sql
SELECT entity_id, processed_entity, location_key, errors, orphan
FROM refresh_state
WHERE entity_ref = :'ref'
ORDER BY CASE WHEN ready_at IS NULL THEN 0 ELSE 1 END, ready_at, entity_id;
```

```sql
SELECT entity_id, hash, CASE WHEN final_entity IS NULL THEN 0 ELSE 1 END AS live,
       COALESCE(winner_candidate_id, entity_id) AS winner_id
FROM final_entities
WHERE entity_ref = :'ref';
```

If a processed candidate wins, bind `winner_id` below to the **newly elected**
ID, not necessarily the previous winner returned above. Include relations
from the outgoing winner and from other live slots, including legacy slots
with a null `winner_candidate_id`. Only the new winner can contribute
relations on its own behalf.

```sql
SELECT DISTINCT r.type, r.target_entity_ref
FROM relations AS r
LEFT JOIN final_entities AS explicit
  ON explicit.winner_candidate_id = r.originating_entity_id
 AND explicit.final_entity IS NOT NULL AND explicit.entity_ref <> r.source_entity_ref
LEFT JOIN final_entities AS legacy
  ON legacy.entity_id = r.originating_entity_id AND legacy.winner_candidate_id IS NULL
 AND legacy.final_entity IS NOT NULL AND legacy.entity_ref <> r.source_entity_ref
WHERE r.source_entity_ref = :'ref'
  AND (r.originating_entity_id = :'winner_id'
       OR explicit.entity_id IS NOT NULL OR legacy.entity_id IS NOT NULL);
```

**Healthy plan**: `refresh_state_entity_ref_idx` followed by a sort of only
that ref's candidates, plus a unique slot lookup by ref. For a selective
source ref, expect indexed relation access and probes of
`final_entities_winner_candidate_id_uniq` and `final_entities_pkey`. Also
check a high fan-out ref for spills during deduplication. Flag full table
scans for a ref with few candidates and relations.

---

## 10. Adversarial: unfiltered count

**User action**: Count the entire catalog with no filters. Establishes
the ceiling for count performance.

**Method call**:

```ts
catalog.queryEntities({
  limit: 0,
  credentials,
});
// totalItems in the response is the full catalog count.
```

**Reference SQL**:

```sql
SELECT count(*) AS count
FROM search
INNER JOIN final_entities ON final_entities.entity_id = search.entity_id
WHERE search.key = 'metadata.name'
  AND search.value IS NOT NULL
  AND final_entities.final_entity IS NOT NULL;
```

**Healthy plan**: Index scan on `search_key_value_entity_idx`. Execution
time proportional to total catalog size.

**Anti-patterns**:

- Seq Scan on `search`; a Sequential Scan on `final_entities` can be healthy
  when it feeds the parallel hash join used by the canonical plan
- Execution time >30s on a production-scale catalog

---

## 11. Orphan candidate lookup

**Context**: Periodic orphan cleanup (`deleteOrphanedEntities`). Runs
every 30 seconds by default. Not user-facing but a constant background
load.

**Reference SQL**:

```sql
SELECT entity_id
FROM refresh_state
WHERE orphan = TRUE
ORDER BY entity_id;
```

The read-only probe omits `FOR UPDATE`. On a disposable writable copy,
compare it with the locking query in a transaction that you roll back.
Row locks can prevent parallel scans and require heap access. Never run
the locking variant against a live catalog or a read replica.

**Healthy plan**: When orphans are rare, expect `refresh_state_orphan_idx`
with an index scan or a bitmap scan and a small sort. Check rows scanned and
heap reads. Target <500ms.

**Anti-patterns**:

- Scanning the wide `refresh_state` heap to retrieve IDs for a few orphans

---

## 12. Ordered disjunction with selective branches

**User action**: List workflows and datasets belonging to the same component.
This scenario captures a case where each branch is fast by itself, but combining
them with `$any` makes the ordered query substantially slower.

**Catalog client call** (`catalogClient` implements `CatalogApi` and uses the
POST predicate endpoint):

```ts
catalogClient.queryEntities({
  query: {
    $any: [
      {
        kind: 'subcomponent',
        'spec.type': 'workflow',
        'relations.partOf': 'component:default/content_analytics_dbt',
      },
      {
        kind: 'api',
        'spec.type': 'dataset',
        'relations.apiProvidedBy': 'component:default/content_analytics_dbt',
      },
    ],
  },
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  fields: ['kind', 'metadata.name', 'metadata.namespace'],
  limit: 2000,
  totalItems: 'exclude',
});
```

**Reference SQL**:

```sql
SELECT final_entities.entity_id, final_entities.final_entity, search.value
FROM search
INNER JOIN final_entities ON final_entities.entity_id = search.entity_id
WHERE search.key = 'metadata.name'
  AND search.value IS NOT NULL
  AND final_entities.final_entity IS NOT NULL
  AND (
    (
      EXISTS (
        SELECT 1 FROM search AS s
        WHERE s.entity_id = final_entities.entity_id
          AND s.key = 'kind' AND s.value = 'subcomponent'
      )
      AND EXISTS (
        SELECT 1 FROM search AS s
        WHERE s.entity_id = final_entities.entity_id
          AND s.key = 'spec.type' AND s.value = 'workflow'
      )
      AND EXISTS (
        SELECT 1 FROM search AS s
        WHERE s.entity_id = final_entities.entity_id
          AND s.key = 'relations.partof'
          AND s.value = 'component:default/content_analytics_dbt'
      )
    )
    OR
    (
      EXISTS (
        SELECT 1 FROM search AS s
        WHERE s.entity_id = final_entities.entity_id
          AND s.key = 'kind' AND s.value = 'api'
      )
      AND EXISTS (
        SELECT 1 FROM search AS s
        WHERE s.entity_id = final_entities.entity_id
          AND s.key = 'spec.type' AND s.value = 'dataset'
      )
      AND EXISTS (
        SELECT 1 FROM search AS s
        WHERE s.entity_id = final_entities.entity_id
          AND s.key = 'relations.apiprovidedby'
          AND s.value = 'component:default/content_analytics_dbt'
      )
    )
  )
ORDER BY search.value ASC, final_entities.entity_id ASC
LIMIT 2001;
```

**Healthy plan**: Uses indexes for every lookup. Track the number of ordered
`metadata.name` candidates inspected before the limit is satisfied, because a
large value makes the correlated branch checks expensive. Compare the combined
query with each branch in isolation when investigating a regression.

**Anti-patterns**:

- Execution time substantially higher than the two branches in isolation.
- Tens of thousands of ordered candidates inspected to return approximately
  2,000 rows.
- Repeated correlated `kind` and `spec.type` index probes for both branches on
  most candidates. The relation lookups may instead appear as one-time hashed
  subplans.

---

## 13. Deep dataset page with default ID ordering

**User action**: Continue a bulk dataset scan without requesting an explicit
order. `queryEntities` defaults to ascending `entity_id` order, unlike the
legacy entity-reference ordering shown in scenario 3. Exclude `totalItems` and
request 10,000 entities; the extra row detects whether another page exists.

**Synthetic cursor**: The ID boundary `'e'` skips most UUID-shaped text IDs
without depending on an existing entity. It is a SQL test boundary, not a
public API cursor token. Check that the boundary skips a substantial portion
of the matching entities and leaves at least 10,001 matches before comparing
timings on another dataset.

**Reference SQL**:

```sql
WITH filtered(entity_id, final_entity) AS (
  SELECT final_entities.entity_id, final_entities.final_entity
  FROM final_entities
  WHERE final_entities.final_entity IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM search AS s
      WHERE s.entity_id = final_entities.entity_id
        AND s.key = 'kind' AND s.value = 'api'
    )
    AND EXISTS (
      SELECT 1 FROM search AS s
      WHERE s.entity_id = final_entities.entity_id
        AND s.key = 'spec.type' AND s.value = 'dataset'
    )
)
SELECT * FROM filtered
WHERE entity_id > 'e'
ORDER BY entity_id ASC
LIMIT 10001;
```

**Healthy plan**: An index range condition on `entity_id` skips earlier IDs.
Filtering uses the search indexes, and LIMIT stops after 10,001 eligible rows.
Track buffer work as well as execution time; a late cursor should not require
visiting every preceding entity.

**Anti-patterns**:

- The cursor appears only as a filter rather than an index range condition.
- Large numbers of earlier IDs are inspected despite the late boundary.
- A blocking sort or materialized CTE prevents LIMIT from stopping the scan.

---

## 14. Deep dataset page ordered by name

**User action**: Continue the same bulk dataset scan as scenario 13, but with
`metadata.name` ascending and `entity_id` ascending as the tie-breaker.

**Synthetic cursor**: Use the fixed pair `('s', 'e')`. Names need not include an
entity named exactly `'s'`: the pair describes an ordering boundary, not an
entity lookup. Verify that it skips most matching names while leaving at
least 10,001 matches. Keep the equality branch even when no name equals `'s'`,
so the reference SQL retains the two-column cursor shape used by the service.

**Reference SQL**:

```sql
WITH filtered(entity_id, final_entity, value) AS (
  SELECT final_entities.entity_id, final_entities.final_entity, search.value
  FROM search
  INNER JOIN final_entities ON final_entities.entity_id = search.entity_id
  WHERE search.key = 'metadata.name'
    AND search.value IS NOT NULL
    AND final_entities.final_entity IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM search AS s
      WHERE s.entity_id = final_entities.entity_id
        AND s.key = 'kind' AND s.value = 'api'
    )
    AND EXISTS (
      SELECT 1 FROM search AS s
      WHERE s.entity_id = final_entities.entity_id
        AND s.key = 'spec.type' AND s.value = 'dataset'
    )
)
SELECT * FROM filtered
WHERE value >= 's'
  AND (value > 's' OR (value = 's' AND entity_id > 'e'))
ORDER BY value ASC, entity_id ASC
LIMIT 10001;
```

**Healthy plan**: The ordered search index provides the page order and the
cursor becomes an index range condition. Compare inspected rows, buffer work,
sort spills, and execution time: first-page scenarios do not reveal work
wasted scanning entries before a deep cursor.

**Anti-patterns**:

- The cursor is applied as a filter while the ordered scan starts before it.
- Hundreds of thousands of repeated index probes to return one page.
- Sorting full entity payloads for a large candidate set before applying LIMIT.

---

## Scenarios 15-19: Conditional permission filters

Scenarios 15-19 cover the filters produced by conditional permission policies
for catalog reads. `AuthorizedEntitiesCatalog` converts the conditional
decision into a predicate and combines it with any request filter as
`{ $all: [permission, requestFilter] }`. The scenarios call
`DefaultEntitiesCatalog` directly with the combined predicate.

They all use this permission predicate, which combines the built-in ownership
rule with a custom rule: entities without an optional readers annotation are
readable by everyone, and entities with it are readable only by the listed
users and groups. The two `kind = 'template'` rules apply to a single kind only.

```ts
const claims = ['user:default/someone', 'group:default/team-a' /* ... */];

const permission = {
  $all: [
    {
      $any: [
        { 'relations.ownedBy': { $in: claims } },
        { 'metadata.annotations.example.com/readers': { $in: claims } },
        {
          $not: {
            'metadata.annotations.example.com/readers': { $exists: true },
          },
        },
      ],
    },
    { $any: [{ 'spec.custom': 'x' }, { $not: { kind: 'template' } }] },
    {
      $any: [
        { $not: { 'spec.a': { $exists: true } } },
        { $not: { 'spec.b': { $exists: true } } },
        { $not: { kind: 'template' } },
      ],
    },
  ],
};
```

In page queries, and in all queries on other databases, `<permission>` in the
reference SQL below stands for the following. This is the per-row form,
which is used for fewer than 10 claims, and for fewer than 100 claims on pages
of more than 100 entities; otherwise, capture the generated SQL as described
in [How to run](#how-to-run).

```sql
(
  EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'relations.ownedby' AND s.value = ANY(:claims)
  )
  OR EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'metadata.annotations.example.com/readers'
      AND s.value = ANY(:claims)
  )
  OR NOT EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'metadata.annotations.example.com/readers'
  )
)
AND (
  EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'spec.custom' AND s.value = 'x'
  )
  OR NOT EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'kind' AND s.value = 'template'
  )
)
AND (
  NOT EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id AND s.key = 'spec.a'
  )
  OR NOT EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id AND s.key = 'spec.b'
  )
  OR NOT EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'kind' AND s.value = 'template'
  )
)
```

On PostgreSQL, facets and count queries compile a filter that contains a
disjunction or a negation into set operations on entity IDs instead. Here the
result is every entity except `<denied set>`, which stands for:

```sql
(
  (
    (
      SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
      WHERE s.key = 'metadata.annotations.example.com/readers'
    )
    EXCEPT (
      (
        SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
        WHERE s.key = 'relations.ownedby' AND s.value = ANY(:claims)
      )
      UNION (
        SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
        WHERE s.key = 'metadata.annotations.example.com/readers'
          AND s.value = ANY(:claims)
      )
    )
  )
  UNION (
    (
      SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
      WHERE s.key = 'kind' AND s.value = 'template'
    )
    EXCEPT (
      SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
      WHERE s.key = 'spec.custom' AND s.value = 'x'
    )
  )
  UNION (
    (
      SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
      WHERE s.key = 'spec.a'
    )
    INTERSECT (
      SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
      WHERE s.key = 'spec.b'
    )
    INTERSECT (
      SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
      WHERE s.key = 'kind' AND s.value = 'template'
    )
  )
)
```

The `COLLATE "C"` makes sorting the IDs and removing duplicates a byte
comparison. The set is joined back with `COLLATE "default"`, so that the
`entity_id` indexes can be used.

**How to measure these scenarios**:

- **Use real claims.** Take one realistic user, typically a few dozen user and
  group references, and repeat with a large list of 100 or more. A correlated
  `s.value = ANY(:claims)` probe reads a single index page, but each time the
  index scan restarts it sorts the array again with collation-aware
  comparisons. On the measured
  replica, a probe took about 0.016 ms with 2 values, 0.33 ms with 40 values
  and 1.1 ms with 173 values.
- **Repeat with `work_mem = '4MB'`**, the PostgreSQL default, as well as with
  the server setting. A hashed set that fits in `hash_mem` on a large server can
  fall back to scanning a list once per row on a smaller one.
- **Use an annotation that few entities have as the readers key.**
- **When evaluating a change to how these filters are compiled, also add a
  claim that owns a large share of the catalog**, such as a group that owns
  100,000 entities. Building such a set up front costs time even in queries
  that only need a few entities.

---

## 15. Catalog list, count, and kind facets as a permission-filtered user

**User action**: Opening the catalog page as a user whose read access comes
from the conditional permission policy above. The request has no filter of its
own, so the permission conditions are the whole filter. The kind picker loads
facets, and the table loads its first page and the total count.

**Method calls**:

```ts
catalog.facets({ filter: permission, facets: ['kind'], credentials });

catalog.queryEntities({
  filter: permission,
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  limit: 20,
  credentials,
});
// The count is the totalItems field in the response.
```

**Reference SQL** (the facets query and the count portion; the list portion is
scenario 1 with `<permission>` in place of the kind condition):

```sql
SELECT search.key AS facet, search.original_value AS value, count(*) AS count
FROM search
WHERE search.key IN ('kind')
  AND search.original_value IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM final_entities
    WHERE final_entities.entity_id = search.entity_id
      AND final_entities.final_entity IS NOT NULL
  )
  AND NOT EXISTS (
    SELECT 1 FROM <denied set> AS fset
    WHERE fset.entity_id COLLATE "default" = search.entity_id
  )
GROUP BY search.key, search.original_value
ORDER BY search.key, search.original_value;

SELECT count(*) AS count
FROM final_entities
WHERE final_entities.final_entity IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM search
    WHERE search.entity_id = final_entities.entity_id
      AND search.key = 'metadata.name' AND search.value IS NULL
  )
  AND NOT EXISTS (
    SELECT 1 FROM <denied set> AS fset
    WHERE fset.entity_id COLLATE "default" = final_entities.entity_id
  );
```

**Healthy plan**: The list walks `metadata.name` in order and stops after 21
rows. The facets and count queries evaluate each permission condition once
for the whole query (hashed, or as a join), not once per entity. Their
execution time is close to an unfiltered facets query or count (scenario 10),
and does not grow with the number of claims.

**Anti-patterns**:

- `EXISTS` / `NOT EXISTS` SubPlans with a loop count close to the number of
  entities, typically attached to a `final_entities_pkey` lookup under a
  Nested Loop or Memoize node. The planner chooses per-row SubPlans there
  because it expects one row per loop.
- Execution time that grows with the number of claims.
- Facets or count execution time an order of magnitude above the unfiltered
  equivalent.

---

## 16. Permission filter combined with a selective request filter

**User action**: Selecting the Component kind on the catalog page as the
same user. The type picker loads facets, and the table loads a page and the
total count.

**Method calls**:

```ts
const filter = { $all: [permission, { kind: 'component' }] };

catalog.facets({ filter, facets: ['spec.type'], credentials });

catalog.queryEntities({
  filter,
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  limit: 20,
  credentials,
});
```

**Reference SQL**: The page is scenario 1 with `AND <permission>` added next
to the `kind = 'component'` condition. The facets and count queries are
scenario 15's, with the `kind = 'component'` condition in the set. In place of
the `NOT EXISTS` against `<denied set>`, they use the following, where
`<entity id>` is `search.entity_id` in the facets query and
`final_entities.entity_id` in the count query:

```sql
EXISTS (
  SELECT 1 FROM (
    (
      SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
      WHERE s.key = 'kind' AND s.value = 'component'
    )
    EXCEPT <denied set>
  ) AS fset
  WHERE fset.entity_id COLLATE "default" = <entity id>
)
```

**Healthy plan**: Each permission condition is evaluated once for the whole
query, or once per entity of the requested kind with a cost that does not
depend on the number of claims. Execution time stays within a small factor of
scenarios 5, 1 and 2.

**Anti-patterns**:

- A Nested Loop driven by the `kind = 'component'` index scan into a
  `final_entities_pkey` lookup (often behind Memoize) whose filter runs the
  `s.value = ANY(:claims)` SubPlan once per row. The semi-join for the
  selective request filter creates this shape, including inside a
  materialized CTE.
- Facets, page, or count times that grow with the number of claims. On the
  measured replica, all three exceeded the timeout with 173 claims at
  `work_mem = 32MB`.

---

## 17. Permission-filtered facets for a rare facet key

**User action**: A facet picker for a field that only a few hundred entities
have, such as an annotation, shown to the same user.

**Method call**:

```ts
catalog.facets({
  filter: permission,
  facets: ['metadata.annotations.example.com/readers'],
  credentials,
});
```

**Reference SQL**: Scenario 15's facets query with
`search.key IN ('metadata.annotations.example.com/readers')`.

**Healthy plan**: Driven by the facet rows for the rare key, through
`search_facets_covering_idx`. The permission conditions are only checked for
the entities that have the key. Execution time is in the low tens of
milliseconds.

**Anti-patterns**:

- Work proportional to the whole catalog. For example, a full scan of
  `final_entities`, or materializing the complete filtered entity set before
  joining it to the few facet rows.

---

## 18. Negated disjunction

**User action**: A filter that excludes entities matching either of two
conditions. For example, entities the user does not own and that carry no
readers restriction. Permission rules built with `not` and `anyOf` produce
this shape.

**Method calls**:

```ts
const filter = {
  $not: {
    $any: [
      { 'relations.ownedBy': { $in: claims } },
      { 'metadata.annotations.example.com/readers': { $exists: true } },
    ],
  },
};

catalog.facets({ filter, facets: ['kind'], credentials });

catalog.queryEntities({
  filter,
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  limit: 20,
  credentials,
});
```

**Reference SQL** (the count portion; the page query keeps the correlated
`NOT (EXISTS ... OR EXISTS ...)` form in place of scenario 1's kind
condition):

```sql
SELECT count(*) AS count
FROM final_entities
WHERE final_entities.final_entity IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM search
    WHERE search.entity_id = final_entities.entity_id
      AND search.key = 'metadata.name' AND search.value IS NULL
  )
  AND NOT EXISTS (
    SELECT 1 FROM (
      (
        SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
        WHERE s.key = 'relations.ownedby' AND s.value = ANY(:claims)
      )
      UNION (
        SELECT s.entity_id COLLATE "C" AS entity_id FROM search AS s
        WHERE s.key = 'metadata.annotations.example.com/readers'
      )
    ) AS fset
    WHERE fset.entity_id COLLATE "default" = final_entities.entity_id
  );
```

**Healthy plan**: The union of the two sets is built once and anti-joined, or
each condition is an anti-join or a hashed SubPlan that runs once.

**Anti-patterns**:

- Correlated SubPlans with loop counts close to the number of entities.
  PostgreSQL does not turn `NOT (EXISTS a OR EXISTS b)` into anti-joins itself.
  It pushes the negation down only after `EXISTS` conditions have been pulled
  up into joins.

---

## 19. Paginated query with a large `$in` under `$any`

**User action**: Listing entities that match either a broad condition or a
narrow one. Here that's one of several common kinds, or owned by the user.
This guards LIMIT short-circuiting against compiling `$in` conditions into
pre-built sets.

**Method call**:

```ts
catalog.queryEntities({
  filter: {
    $any: [
      { kind: { $in: ['component', 'api', 'resource', 'subcomponent'] } },
      { 'relations.ownedBy': { $in: claims } },
    ],
  },
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  limit: 20,
  credentials,
});
```

**Reference SQL**: Scenario 1 with this condition in place of the kind
condition:

```sql
(
  EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'kind'
      AND s.value = ANY('{component,api,resource,subcomponent}')
  )
  OR EXISTS (
    SELECT 1 FROM search AS s
    WHERE s.entity_id = final_entities.entity_id
      AND s.key = 'relations.ownedby' AND s.value = ANY(:claims)
  )
)
```

**Healthy plan**: Walks `metadata.name` in order and stops after 21 rows.
Most candidates match the broad branch, so only a few per-row checks are
needed. Execution time is in the low tens of milliseconds.

**Anti-patterns**:

- Building a set of all entities that match the broad branch (hundreds of
  thousands) before the first row is returned, for example by compiling `$in`
  as an uncorrelated `entity_id IN (SELECT ...)`. That form is hashed in full,
  so LIMIT cannot stop early. With a small `work_mem` the set no longer fits in
  `hash_mem`, and PostgreSQL falls back to scanning it once per row.
- The same applies to a negated large `$in` compiled to `NOT IN (SELECT ...)`.

---

## 20. Late page of a selective list ordered by name

**User action**: Paging forward in the catalog table to names starting late in
the alphabet, for a kind with few entities (`group`) and one with many
(`component`).

**Method call**:

```ts
catalog.queryEntities({
  filter: { kind: 'group' }, // and { kind: 'component' }
  orderFields: [{ field: 'metadata.name', order: 'asc' }],
  cursor, // positioned after names starting with 't'
  limit: 20,
  credentials,
});
```

A cursor carries its own filter and ordering, and `queryEntities` ignores the
top-level `filter` and `orderFields` when a cursor is given. Fetch a separate
cursor for each kind and for each permission and claim-list variant, rather
than reusing one and changing the filter.

**Reference SQL**: Scenario 1 with the cursor condition added:

```sql
AND search.value >= 't'
AND (search.value > 't' OR (search.value = 't' AND final_entities.entity_id > ''))
```

**Healthy plan**: Without permissions, walks `metadata.name` from the cursor
and stops after 21 rows. With permissions, a small kind such as `group` is
driven from the kind or the permission set, not from the name order.

**Anti-patterns**:

- Walking the name index from the cursor while checking every entity of
  another kind against the permission filter per row. For `group` this reads
  the rest of the catalog to find 21 rows, with a per-row `= ANY(:claims)`
  probe for each.

---

## 21. Request filters with a long `$in` list

**User action**: A client filtering on many values of one field, for example a
script or plugin streaming entities of 30 different `spec.type` values. These
cases have no permission filter, and the list length does not depend on the
user.

**Method calls**: `catalog.queryEntitiesStream` or paged `queryEntities`
ordered by entity ID, with each of these filters:

```ts
const types = [
  /* 30 spec.type values */
];

// adv_types_or_api
{
  $any: [{ 'spec.type': { $in: types } }, { kind: 'api' }];
}

// adv_types_or_broad
{
  $any: [
    { 'spec.type': { $in: [...types, 'workflow', 'dataset'] } },
    { 'spec.lifecycle': 'production' },
  ];
}

// adv_comp_not_types
{
  $all: [{ kind: 'component' }, { $not: { 'spec.type': { $in: types } } }];
}
```

**Healthy plan**: Lists on `kind`, `metadata.namespace`, `spec.type` and
`spec.lifecycle` are probed per row, as with short lists: each of their values
matches a large share of the catalog, so a set of them is close to the whole
catalog. The total cost of a full stream grows with the number of matching
entities.

**Anti-patterns**:

- A set of entity IDs built for a list on one of the broad fields.
- A negated list planned as a filter that scans a materialized set again for every
  row.

---

## 22-24. SCM event refresh target selection

**User action**: A source control event schedules a catalog refresh through
`GenericScmEventRefreshProvider`. Measure one event per case:

| Scenario | Event                | Input                                           |
| -------- | -------------------- | ----------------------------------------------- |
| 22       | `location.updated`   | An exact URL matching one candidate             |
| 23       | `location.updated`   | An exact URL matching no candidates             |
| 24       | `repository.updated` | A repository prefix matching tens of candidates |

The SCM update sets `next_update_at` and increments `processing_revision`
atomically for each matching candidate. A refresh key identifies its own
candidate, while a matching annotation identifies only the live slot's winner.
To measure the write cost, time the event handler separately on a disposable
writable database with the same three inputs. The [claim benchmark](../README.md)
reads `processing_revision` without incrementing it.

**Read-only SQL (PostgreSQL)**: Run `EXPLAIN (ANALYZE, BUFFERS)` on the
`SELECT` below in a read-only transaction. Do not call the event handler or
run `EXPLAIN ANALYZE` on the `UPDATE`. Selecting `ctid` retains heap access
for target rows. This measures target selection, not the cost of updating
rows, maintaining indexes, or taking row locks. Use
`SET LOCAL max_parallel_workers_per_gather = 0` so the `SELECT` does not
introduce parallelism unavailable to the `UPDATE`.

```sql
SELECT refresh_state.entity_id, refresh_state.ctid
FROM refresh_state
WHERE refresh_state.entity_id IN (
  SELECT rk.entity_id
  FROM refresh_keys AS rk
  WHERE rk.key IN (:'url', :'url_variant')
  UNION
  SELECT COALESCE(f.winner_candidate_id, f.entity_id) AS entity_id
  FROM search AS s
  JOIN final_entities AS f ON f.entity_id = s.entity_id
  WHERE f.final_entity IS NOT NULL
    AND s.key IN (
      'metadata.annotations.backstage.io/managed-by-location',
      'metadata.annotations.backstage.io/managed-by-origin-location'
    )
    AND s.value IN (:'url', :'url_variant')
);
```

For exact cases bind the `url:`-prefixed event URL and its `/blob/` to
`/tree/` variant if different; otherwise use one value. For the prefix case,
replace both `IN` predicates on `rk.key` and `s.value` with `LIKE :'prefix_pattern'`.
Bind the `url:`-prefixed repository URL ending in `/` followed by `%`.
Redact URLs, prefixes, and any other private values from saved plans.

Check IDs, not just counts. For an annotation-only match, choose a shared
ref whose winner differs from its slot ID. A stale winner ID must not match
a replacement by ref. A legacy live slot falls back to its own ID. The
historical ref-based plans are not correctness references for shared refs.

**Healthy plan**: Exact matches use the refresh key index and the search
key/value index. The search branch probes the slot primary key without a
candidate lookup by ref. The outer query probes `refresh_state_pkey` only
for matching IDs; on an exact miss, the outer probe is never executed.
A prefix can still filter a large annotation-key index range by `LIKE`;
measure that work separately from target lookup.

**Anti-patterns**:

- A sequential scan of outer `refresh_state`, especially for an exact miss.
- Work on outer `refresh_state` that grows with the catalog size rather
  than with the number of matched candidates.

---

## 25. Full bucket reconciliation

`writeBucket` reads the current assertions before pruning omissions. Bind
`provider` to both a large and a small provider. Compare the number of rows
returned with the number read, and watch for sorts spilling to disk.

```sql
SELECT entity_id, entity_ref
FROM refresh_state
WHERE source_type = 'provider' AND source_key = :'provider'
  AND bucket = '' AND orphan = FALSE
ORDER BY entity_id;
```

**Healthy plan**: The ownership index should support small buckets. A scan
may be cheaper when a provider owns a large fraction of the catalog.

`writeBucket` also checks incoming refs in batches of up to 500, including
retained orphans. Test a mix of existing and new assertions, including a
ref claimed by another provider. Only rows in this bucket should match.

```sql
SELECT entity_id, entity_ref, unprocessed_entity_hash, location_key, orphan
FROM refresh_state
WHERE source_type = 'provider' AND source_key = :'provider' AND bucket = ''
  AND entity_ref = ANY(:'refs'::text[])
ORDER BY entity_id;
```

For a large bucket and a selective batch, check whether
`refresh_state_bucket_uniq` narrows the scan to the requested refs rather
than reading the whole bucket for each batch.

## 26. Child discovery during subtree deletion

`deleteCandidates` looks up one generation at a time, excluding withdrawn
children. Bind `parent_ids` to a PostgreSQL array of candidate IDs, not
entity refs. Check a leaf, a high fan-out parent, and a wide generation
with more than 1,000 parents.

```sql
SELECT entity_id, entity_ref
FROM refresh_state
WHERE source_type = 'entity' AND source_key = ANY(:'parent_ids'::text[]) AND orphan = FALSE
ORDER BY entity_id;
```

**Healthy plan**: For a single parent, an index lookup using the first two
columns of `refresh_state_bucket_uniq`, not a scan per parent.

Like scenario 11, scenarios 25 and 26 omit `FOR UPDATE` for read-only use.
They do not measure lock contention or the cost of modifying rows.

---

## 27. Manual refresh target selection

Unlike published ancestry (scenario 8), a manual refresh starts with every
candidate for the requested ref. Choose a shared ref with distinct parents
that themselves share a ref with unrelated candidates.

```sql
SELECT entity_id, source_type, source_key, orphan
FROM refresh_state
WHERE entity_ref = :'ref';
```

For each level, collect unseen parent IDs from `source_key` on non-orphan
rows with `source_type = 'entity'`. Bind the entire level as a PostgreSQL
array in `parent_ids`. Do not expand ancestor refs back into candidates.

```sql
SELECT entity_id, source_type, source_key, orphan
FROM refresh_state
WHERE entity_id = ANY(:'parent_ids'::text[]);
```

**Healthy plan**: `refresh_state_entity_ref_idx` for the initial fan-out,
then `refresh_state_pkey` probes for selective parent batches. These reads
exclude the scheduling update.

---

## Global anti-patterns

These should NEVER appear in any of the above queries:

1. **Seq Scan on `search`** — The measured production-scale table is 34GB of
   heap data and 43GB including indexes, with approximately 21.9M rows in
   planner statistics. Any sequential scan is catastrophic.
2. **Seq Scan on `relations`** — The measured table is 1.7GB of heap data and
   2.3GB including indexes, with approximately 6.1M rows. Use indexes.
3. **Materialized CTE** — Prevents LIMIT short-circuiting. Was the
   original cause of slow paginated queries.
4. **Temp file spills** (look for `Buffers: temp` in EXPLAIN output) —
   Indicates the query is materializing a large intermediate result.
5. **Nested Loop with Seq Scan inner** — Usually means a missing index
   on the inner table's join column.
6. **Per-row `= ANY(array)` SubPlans over many rows** — A correlated
   `EXISTS (... s.value = ANY(:values))` with a loop count in the tens of
   thousands. Each time the index scan restarts, it sorts the array again with
   collation-aware comparisons, so the cost per loop grows with the length of the array even
   though only one index page is read. Exceptions: lists on `kind`,
   `metadata.namespace`, `spec.type` and `spec.lifecycle` are probed per row
   on purpose, since each of their values matches a large share of the catalog
   (see scenario 21). So are lists inside an `$any` or a `$not` with fewer
   than 100 values or on a page of up to 100 entities, where the probe costs
   less than building the set. Probes of 100 values or more, and of 10 or more
   on such pages, should show the hashed `(value || '') = ANY(...)` filter
   rather than an `= ANY` index condition.

7. **Nested Loop with a Join Filter over a Materialize of a set** — The
   candidate rows are walked in the order of the sort field and each one is
   compared against every row of a materialized set of entity IDs, with
   `Rows Removed by Join Filter` in the millions. PostgreSQL chooses this
   under a LIMIT when it expects the matches to be spread evenly in sort
   order. Sorted queries with a long list that is a direct condition should
   instead build the set first, hash join it, and sort the matches, see
   `sortsAfterMatching` in `src/service/request/longInLists.ts`.

Facets and count queries (scenarios 15-18) have no LIMIT and must visit the
whole filtered set. For those queries, a bounded spill of an intermediate set
at a small `work_mem` is acceptable. Per-row work that grows with the number of
entities times the number of claims is not.
