# Entity queries

How `DefaultEntitiesCatalog` turns a request into SQL. Each step lives in its
own place, so that a decision is made once and a strategy can be read on its
own:

1. **Plan** (`plan.ts`): `planEntityQuery` makes every decision about the
   shape of the list and count queries of a `queryEntities` call, from the
   request, the database and the document engine's counts. It is pure and
   has unit tests. `EntityQueryPlan` documents each decision.
2. **Rules** (`rules/`): what the plan decides from.
   - `longInLists.ts`: how long `$in` lists are matched on the search table,
     and when a sorted list is sorted after matching.
   - `setFilter.ts`: when a whole-set query (count, facets) uses set
     operations.
   - `documentSelectivity.ts`: the document engine's capped, cached counts,
     and the decisions made from them.
3. **Filters** (`filters/`): the compilers of a filter into SQL conditions,
   one per strategy.
   - `searchTable.ts` (entry: `applyEntityFilterToQuery.ts`): per-row
     conditions on the search table.
   - `searchSets.ts`: sets of entity IDs combined with union, intersect and
     except.
   - `documents.ts`: conditions on the `search_documents` table.
4. **Build** (`build/`): the queries, carrying out a plan.
   - `list.ts`, `count.ts`: the list and count queries of `queryEntities`.
   - `predicates.ts`: applies the filter and the full text filter in the form
     the plan chose, and fetches the IDs of the first phase.
   - `facets.ts`: the facets query.

`documentShape.ts` holds the layout of the `search_documents` table as queries
see it, shared by the document compiler and its rules.

When changing anything here, see `AGENTS.md` at the root of the plugin: the
query battery in `src/tests/performance/query-battery` has the scenarios and
measurements behind these rules.
