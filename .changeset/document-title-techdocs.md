---
'@backstage/plugin-techdocs': patch
---

In the new frontend system, the TechDocs reader now sets the browser's document title through the app's document title support instead of `react-helmet`. The title shows the current documentation page, the entity name, and the app title.

Group headings on the TechDocs home page no longer replace the browser tab title.
