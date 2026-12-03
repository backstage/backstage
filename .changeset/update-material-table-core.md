---
'@backstage/core-components': minor
---

Updated `@material-table/core` to `^4.3.45`

Updated `@material-table/core` to replace the EOL `react-beautiful-dnd` dependency used by v3 with `@hello-pangea/dnd`.
Tests that locate table column headers by querying for buttons and filtering for `SPAN` elements need to be updated.
Query for the `columnheader` role instead, for example `screen.getAllByRole('columnheader')`,
since sortable header markup has changed.
