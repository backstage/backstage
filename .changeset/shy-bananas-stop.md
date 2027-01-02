---
'@backstage/plugin-kubernetes-node': patch
---

Added `kubernetesProxyPermissionResourceRef` for the Kubernetes proxy permission resource type, along with the `KubernetesProxyPermissionResource` type. The initial resource is cluster-only (`kind: 'cluster'`) so frontend checks that pass a cluster-name `resourceRef` can evaluate cluster-scoped conditions.
