---
'@backstage/backend-defaults': patch
---

Added continuous scheduler execution with sticky database ownership and background renewal. Callbacks run sequentially with a short pause and no invocation deadline. The required task timeout controls the lease duration, with heartbeat intervals derived from it and bounded between one second and one hour. Lost ownership and shutdown abort the callback, while transient renewal errors are retried until the lease safety deadline. Expired ownership can be taken over without waiting for scheduler cleanup.
