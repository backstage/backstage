---
'@backstage/plugin-kubernetes-backend': minor
---

**BREAKING**: Added cluster-scoped attribute-based access control for the Kubernetes API proxy. `KubernetesProxy.createRequestHandler` now requires a `permissionsRegistry` option (the same `coreServices.permissionsRegistry` already used when registering the plugin) so conditional `isCluster` decisions can be evaluated against each proxied request. Pass that service through when constructing the request handler outside the default plugin wiring. Permission policies can allow or deny proxy requests for specific clusters with the `isCluster` rule. `kubernetesConditions` and `createKubernetesProxyConditionalDecision` are exported for use in permission policies. Frontend permission checks accept the cluster name as `resourceRef`, so cluster-scoped conditions such as `isCluster` apply to UI gates such as pod logs. Path-based attributes are not available on the frontend; those rules are evaluated on the proxied request.
