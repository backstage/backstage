---
'@backstage/plugin-kubernetes-backend': patch
---

Added attribute-based access control for the Kubernetes API proxy. Permission policies can allow or deny proxy requests with the `isCluster`, `isNamespace`, `isResourceType`, `isAction`, and `isVerb` rules. When a policy returns a conditional decision, the proxy evaluates it using the target cluster and attributes parsed from the request path, including namespace, resource type, verb, and action. Those conditional decisions deny requests whose paths cannot be parsed unambiguously. Requests with a `proxy`, `exec`, `attach`, or `portforward` subresource are classified as exec operations. `kubernetesConditions` and `createKubernetesProxyConditionalDecision` are exported for use in permission policies.
