---
'@backstage/plugin-kubernetes-node': patch
---

Added `kubernetesProxyPermissionResourceRef` for the Kubernetes proxy permission resource type, along with the `KubernetesProxyRequest` and `KubernetesAction` types. A proxy request includes the target cluster and parsed path attributes — verb, action, resource type, namespace, subresource, and API group — so permission rules can evaluate it.
