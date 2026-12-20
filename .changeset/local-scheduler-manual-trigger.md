---
'@backstage/backend-defaults': patch
---

Fixed scheduled tasks with `scope: 'local'` and `frequency: { trigger: 'manual' }`, which used to run once a second instead of waiting to be triggered.
