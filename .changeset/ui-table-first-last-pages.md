---
'@backstage/ui': patch
---

Tables using complete or offset pagination now show First and Last page controls by default, with corresponding navigation handlers and optional callbacks through `useTable`.

Failed page navigation keeps the current table page navigation available for retry. In offset and cursor modes, pending reloads are preserved when navigation changes, and pagination is temporarily disabled while changed search, sort, filter, or page-size inputs wait to reload to not serve stale content.

**Affected components:** Table, TablePagination, `useTable`
