---
'@backstage/plugin-techdocs': patch
---

Fixed the TechDocs reader stylesheet so theme fonts and keyboard key accents apply correctly. Invalid CSS declarations outside any rule were causing the browser to drop following style rules.
