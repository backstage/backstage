---
'@backstage/plugin-scaffolder-react': minor
---

Apps using the new frontend system can replace the Scaffolder review table by registering a `SwappableComponentBlueprint` for `ReviewStateContent`. The replacement receives prepared values after masking, and the wizard controls continue to work as before.

Review field paths now distinguish keys containing `/` or `~` from nested fields.
