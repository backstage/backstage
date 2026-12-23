---
'@backstage/core-components': patch
---

Fixed `LogViewer` dropping the browser's text selection whenever the surrounding component re-rendered with the same log text. The row component was recreated on every render, which made React remount the visible rows and replace their DOM nodes. It is now defined once, so re-rendering the viewer no longer replaces the rows.
