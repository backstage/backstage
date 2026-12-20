---
'@backstage/plugin-signals-backend': patch
---

Signals now requests fan-out from the events service. If you provide a custom events service, support `instances: 'all'` so clients connected to any backend instance receive signals.
