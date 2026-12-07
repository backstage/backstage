---
'@backstage/plugin-catalog-react': patch
---

Fixed catalog filters reverting to the values from page load when filter components remount, for example when the catalog switches to the condensed filter layout. This could also make the catalog page switch back and forth between two kinds indefinitely.
