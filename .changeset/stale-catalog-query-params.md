---
'@backstage/plugin-catalog-react': patch
---

Fixed catalog filters reverting to the values from page load when filter components remount, for example when the catalog switches to the condensed filter layout. This could also make the catalog page switch back and forth between two kinds indefinitely.

The `queryParameters` of `useEntityList` now leave out values of filters that have changed since the latest navigation, since those values are no longer current. Custom filter components should fall back to the current value in `filters` when a query parameter is missing, rather than resetting the filter.
