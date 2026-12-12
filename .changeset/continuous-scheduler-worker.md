---
'@backstage/backend-defaults': patch
---

Added continuous scheduler execution with sticky database ownership and background lease renewal. Callbacks run sequentially with a short pause; optional invocation timeouts abort the callback and wait for it to settle before retrying. Lost ownership and shutdown abort the callback, while transient renewal errors are retried until the lease safety deadline. Expired ownership can be taken over by another backend instance without waiting for scheduler cleanup.
