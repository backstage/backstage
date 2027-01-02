---
'@backstage/plugin-kubernetes-common': minor
---

**BREAKING**: The `kubernetesProxyPermission` is now a `ResourcePermission` with resource type `kubernetes-proxy-request`. This enables cluster-scoped conditional policies on the Kubernetes proxy endpoint. Permission policies that reference this permission may need to be updated to handle conditional decisions. Frontend code that checks `kubernetesProxyPermission` with `usePermission` or `RequirePermission` must pass a `resourceRef` set to the target **cluster name** (the same value as the `Backstage-Kubernetes-Cluster` header). Checks without a `resourceRef` are rejected by the permission backend. The kubernetes backend resolves those refs through `getResources` so conditional rules such as `isCluster` work for frontend gates (for example pod logs). Backend proxy authorization continues to evaluate conditions on each proxied request. A new `RESOURCE_TYPE_KUBERNETES_PROXY` constant is exported for use in permission policies.
