---
'@backstage/plugin-kubernetes-backend': patch
---

Added cluster-scoped attribute-based access control for the Kubernetes API proxy. Permission policies can allow or deny proxy requests for specific clusters with the `isCluster` rule. When a policy returns a conditional decision, the proxy evaluates it using the target cluster and attributes parsed from the request path, including namespace, resource type, verb, and action. Those conditional decisions deny requests whose paths cannot be parsed unambiguously. Separate rules that match namespace, resource type, verb, or action on their own are not available. `kubernetesConditions` and `createKubernetesProxyConditionalDecision` are exported for use in permission policies.
