---
'@backstage/plugin-kubernetes-node': patch
---

Added `kubernetesProxyPermissionResourceRef` and the `KubernetesProxyPermissionResource` type (`{ cluster: string }`) so frontend checks that pass a cluster-name `resourceRef` can evaluate `isCluster` conditions.
