---
'@backstage/plugin-events-node': patch
'@backstage/plugin-events-backend': patch
---

Expose shared errors for unsupported request charsets and media types to event body parsers, and use the same errors in the events backend.
