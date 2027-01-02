---
'@backstage/plugin-kubernetes-backend': patch
---

Added cluster-scoped attribute-based access control for the Kubernetes API proxy. Permission policies can allow or deny proxy requests for specific clusters with the `isCluster` rule. `kubernetesConditions` and `createKubernetesProxyConditionalDecision` are exported for use in permission policies. Frontend permission checks can pass the cluster name as `resourceRef`; the backend resolves those refs with `getResources` so conditional policies apply to UI gates such as pod logs.
