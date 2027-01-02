---
'@backstage/plugin-kubernetes-common': minor
---

**BREAKING**: The `kubernetesProxyPermission` is now a `ResourcePermission` with resource type `kubernetes-proxy-request`. This enables cluster-scoped conditional policies on the Kubernetes proxy endpoint. Permission policies that reference this permission may need to be updated to handle conditional decisions. Frontend code that checks `kubernetesProxyPermission` with `usePermission` or `RequirePermission` must pass a `resourceRef` set to the target **cluster name** (the same value as the `Backstage-Kubernetes-Cluster` header). That resolves to a cluster-only permission resource, so frontend checks currently support only cluster-scoped conditions such as `isCluster`. Treat permission errors as not granted. Path-based rules are enforced by the proxy on the actual request. Checks without a `resourceRef` are rejected by the permission backend. A new `RESOURCE_TYPE_KUBERNETES_PROXY` constant is exported for use in permission policies.
