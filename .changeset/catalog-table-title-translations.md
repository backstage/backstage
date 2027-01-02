---
'@backstage/plugin-catalog': patch
---

Catalog table headings and built-in kind labels now support separate translations for singular and plural counts. While the count is loading, the heading uses the count-free `catalogTable.loadingTitle` and `catalogTable.loadingKinds` messages in `catalogTranslationRef`.
