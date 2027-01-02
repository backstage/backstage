---
'@backstage/plugin-search-react': patch
---

Migrated `SearchFilter.Checkbox`, `SearchFilter.Select` and `SearchFilter.Autocomplete` from Material UI to Backstage UI. `SearchFilter.Autocomplete` is now a select with a search field, and its `limitTags` and `filterSelectedOptions` props are deprecated and no longer have any effect.
