---
'@backstage/core-components': patch
---

Fixed `LogViewer` not showing text that is added to the last line of a log, which happened when a streamed log was cut off in the middle of a line or ended with a line break.
