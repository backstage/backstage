---
'@backstage/plugin-kubernetes-common': minor
---

**BREAKING**: `kubernetesProxyPermission` is now a `ResourcePermission` with resource type `kubernetes-proxy-request`. Frontend `usePermission` / `RequirePermission` checks must pass a `resourceRef` set to the target cluster name; checks without one are rejected. Export `RESOURCE_TYPE_KUBERNETES_PROXY` for permission policies. See the [Kubernetes proxy](https://backstage.io/docs/features/kubernetes/proxy) docs.
