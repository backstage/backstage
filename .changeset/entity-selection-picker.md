---
'@backstage/plugin-catalog-react': minor
---

Added an experimental `EntitySelectionPicker` component to the `/alpha` export, for picking one or more entities from the catalog. The current selection stays at the top of the list, where entities can be removed, and typed entity references can be picked, including references to entities that are not in the catalog when `allowMissingEntities` is set. Changes can be applied right away or when the popover closes, which suits filters, and the popover can show a custom footer and empty state.
