---
'@backstage/backend-defaults': patch
---

Fixed the Redis cache store hanging forever after a dropped connection. Connection errors are now reported through the cache error handler, and the store reconnects instead of leaving all later cache calls waiting.
