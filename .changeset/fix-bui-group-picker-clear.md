---
'@backstage/plugin-scaffolder': patch
---

Fixed the Backstage UI theme's `MyGroupsPicker` so clearing its input removes the selected group. Leaving the field after typing an unmatched value restores the selected group's label, and leaving it while groups are loading preserves the saved selection.
