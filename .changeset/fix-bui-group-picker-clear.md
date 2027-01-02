---
'@backstage/plugin-scaffolder': patch
---

Fixed the Backstage UI theme's `MyGroupsPicker` so clearing its input removes the selected group and pressing Tab selects a highlighted group. Leaving the field after typing an unmatched value restores the selected group's label. A saved group is preserved while options load or if it is missing from the list.
