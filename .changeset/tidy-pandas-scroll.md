---
'@backstage/plugin-techdocs': patch
---

Fixed the TechDocs previous/next footer hiding the end of the page when the footer is taller than 50px (e.g. docs built with Zensical). The footer now uses `position: sticky` instead of `position: fixed`, so it takes up space in the page flow and the last lines can always be scrolled clear of it.
