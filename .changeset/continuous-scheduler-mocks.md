---
'@backstage/backend-test-utils': minor
---

Scheduler mocks now accept continuous task definitions. Use `triggerTask` to run a continuous callback once. Test backend startup skips continuous tasks because they may wait indefinitely for work.
