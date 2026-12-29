---
'@backstage/plugin-app-react': patch
---

Added the `DocumentTitleApi` and its `documentTitleApiRef`, which write the browser's document title from the title segments of the current page. Provide your own implementation to change how the title is written, for example through a library that manages the document head.
