---
'@backstage/plugin-catalog-backend': minor
'@backstage/plugin-catalog-node': minor
---

Catalog processing can now be given a per-entity deadline with the optional `catalog.processingTimeout` configuration. When that deadline is reached, processors receive a cancellation signal and can stop their work cooperatively. Processors that do not support cancellation keep working exactly as before, but still hold their processing slot until their work actually settles, so a processor that ignores the signal can still delay other entities. With no timeout configured, catalog processing behaves as before.
