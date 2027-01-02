---
'@backstage/plugin-kubernetes-node': patch
---

Added `kubernetesProxyPermissionResourceRef` and the cluster-only `KubernetesProxyPermissionResource` type (`kind: 'cluster'`) so frontend checks that pass a cluster-name `resourceRef` can evaluate `isCluster` conditions.
