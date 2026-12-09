---
'@backstage/ui': patch
---

Added optional First and Last page controls for tables using complete or offset pagination. Enable them with `paginationOptions.showFirstLastButtons: true` in `useTable`, or set `showFirstLastButtons` and provide navigation handlers when controlling pagination directly. The controls are hidden by default.

Failed page navigation keeps the current table page navigation available for retry. In offset and cursor modes, pending reloads are preserved when navigation changes, and pagination is temporarily disabled while changed search, sort, filter, or page-size inputs wait to reload to not serve stale content.

**Affected components:** Table, TablePagination, `useTable`
