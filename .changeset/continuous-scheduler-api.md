---
'@backstage/backend-plugin-api': minor
---

Added `frequency: { trigger: 'continuous' }` for scheduler tasks that repeatedly execute on one lease-owning backend instance. The `timeout` schedule option is now optional for continuous tasks and remains required for other frequencies. Continuous tasks require global scope.
