---
'@backstage/plugin-events-backend': patch
---

The event bus cleanup now removes old events in larger batches and only checks for stale subscribers again when there may be more to remove, so large backlogs of old events are cleared several times faster.
