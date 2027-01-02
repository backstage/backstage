---
'@backstage/plugin-kubernetes-backend': minor
---

**BREAKING**: The Kubernetes API proxy now requires a `permissionsRegistry` option on `KubernetesProxy.createRequestHandler`, and the public `KubernetesEnvironment` type requires `permissionsRegistry` as well — custom `KubernetesRouter` environments must provide `coreServices.permissionsRegistry`. The proxy evaluates conditional `isCluster` policies. Export `kubernetesConditions` and `createKubernetesProxyConditionalDecision` for permission policies. Frontend checks that pass a cluster-name `resourceRef` support cluster-scoped conditions such as `isCluster`. See the [Kubernetes proxy](https://backstage.io/docs/features/kubernetes/proxy) docs.
