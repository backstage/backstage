---
'@backstage/plugin-kubernetes-backend': minor
---

**BREAKING**: `KubernetesProxy.createRequestHandler` now requires a `permissionsRegistry` option. Pass `coreServices.permissionsRegistry` when constructing the handler.

Added cluster-scoped conditional proxy policies through the new `kubernetesConditions` and `createKubernetesProxyConditionalDecision` exports. See the [Kubernetes proxy](https://backstage.io/docs/features/kubernetes/proxy) documentation.
