---
'@backstage/plugin-kubernetes-node': patch
---

Added `kubernetesProxyPermissionResourceRef` for the Kubernetes proxy permission resource type, along with the `KubernetesProxyRequest` type. The request resource includes the target cluster name so permission rules can evaluate cluster-scoped conditions on proxy requests.
