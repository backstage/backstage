---
'@backstage/backend-defaults': patch
---

Added `enableReadyCheck` and `enableOfflineQueue` options to the Valkey cluster cache store configuration.

The Valkey store uses the iovalkey `Cluster` client, whose cluster-level ready check issues a `CLUSTER INFO` command. Deployments whose ACL users do not permit that command could not disable the check, and until now there was no way to configure it or the offline queue. Both options can now be set under `backend.cache.valkey.cluster`, alongside the existing per-node `defaults`. Note that cluster topology discovery still uses `CLUSTER SLOTS`, which must remain permitted for cluster mode to work:

```yaml
backend:
  cache:
    store: valkey
    connection: redis://localhost:6379
    valkey:
      cluster:
        rootNodes:
          - redis://localhost:6379
        enableReadyCheck: false
        enableOfflineQueue: false
```

Cluster `rootNodes` entries now also accept connection URLs in addition to iovalkey connection option objects. Credentials in a node entry only apply to that node — nodes discovered through `CLUSTER SLOTS` only receive the options under `defaults` — so put `username` and `password` under `defaults` unless every node of the cluster is listed.
