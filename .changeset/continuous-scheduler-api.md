---
'@backstage/backend-plugin-api': minor
---

Added continuous task definitions with `frequency: { trigger: 'continuous' }` and a required `timeout` controlling renewable lease duration. Continuous tasks require global scope and do not have an invocation deadline. The config reader accepts continuous schedules when called with `{ allowContinuous: true }`, preserving its existing return contract by default.
