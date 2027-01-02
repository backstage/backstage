---
'@backstage/plugin-kubernetes-node': minor
---

**BREAKING**: Added `kubernetesProxyPermissionResourceRef`, `KubernetesAction`, and the discriminated `KubernetesProxyPermissionResource` type (`kind: 'cluster' | 'request'`). Frontend `resourceRef` resolution uses the cluster-only variant; the proxy evaluates the request variant with parsed path attributes. See the [Kubernetes proxy](https://backstage.io/docs/features/kubernetes/proxy) docs.
