---
id: proxy
title: Kubernetes Backend Proxy Endpoint
sidebar_label: Proxy
description: Interacting with the Kubernetes API in Backstage plugins
---

[Contributors](../../references/glossary.md#contributor) wanting to
create [developer portal](../../references/glossary.md#developer-portal) experiences based on data from Kubernetes (e.g. for
interacting with [Custom Resources](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/)
beyond the default behaviors of the existing [Kubernetes plugin](../../references/glossary.md#kubernetes-backstage-plugin)) can leverage the
Kubernetes backend plugin's proxy endpoint to allow them to make arbitrary
requests to the [REST API](https://kubernetes.io/docs/reference/using-api/api-concepts/).

Here is a snippet fetching namespaces using the `KubernetesBackendClient` library

```typescript
import { useApi } from '@backstage/core-plugin-api';
import { kubernetesApiRef } from '@backstage/plugin-kubernetes';

const CLUSTER_NAME = ''; // use a known cluster name

const kubernetesApi = useApi(kubernetesApiRef);
await kubernetesApi.proxy(CLUSTER_NAME, '/api/v1/namespaces');
```

## How it works

The proxy will interpret the
[`Backstage-Kubernetes-Cluster`](https://backstage.io/docs/reference/plugin-kubernetes-backend.header_kubernetes_cluster)
header as the name of the cluster to target. This name will be compared to each cluster
returned by all the configured [cluster locators](https://backstage.io/docs/features/kubernetes/configuration#clusterlocatormethods)
-- the first cluster whose [`name` field](https://backstage.io/docs/features/kubernetes/configuration#clustersname) matches
the value in the header will be targeted.

Then the request will be forwarded to the cluster.

Overall, the only changes to each request are:

- the endpoint's base URL prefix is stripped.
- the `Backstage-Kubernetes-Authorization` header becomes the `Authorization` header that is used when forwarding the request.
- the caller's `Authorization` and `Cookie` headers are removed, so they are never forwarded to the target cluster.

The proxy expects a `KubernetesAuthTranslator` to be provided that is used to decorate all requests with `Auth` by default. It does this by supplying a `serviceAccountToken` field into `clusterDetails` using the defined `authProvider` in `clusterDetails`.

## Authentication

The proxy has no provisions for mTLS, so it cannot be used to connect to
clusters using the [x509 Client Certs](https://kubernetes.io/docs/reference/access-authn-authz/authentication/#x509-client-certs)
authentication strategy.\
The current `/proxy` Implementation expects a
[Bearer token](https://kubernetes.io/docs/reference/access-authn-authz/authentication/#putting-a-bearer-token-in-a-request)
to be provided as a `Backstage-Kubernetes-Authorization` header for a target cluster. This token will be used as the `Authorization` header when forwarding a request to a target cluster.

## How to disable the proxy endpoint via PermissionPolicy

The kubernetes plugin can disable the use of the `proxy` endpoint by leveraging the permission framework. This integration allows admins to use well defined PermissionPolicies to restrict the use of the endpoint all together. The `proxy` endpoint can return 403 errors even if it has a valid ID token attached that a cluster would authorize thus allowing integrators the confidence that Backstage is not accessing kubernetes clusters on behalf of undesired parties.

This feature assumes your backstage instance has enabled the [permissions framework](https://backstage.io/docs/permissions/getting-started)

A sample policy like:

```typescript
import {
  AuthorizeResult,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';

class KubernetesDenyAllProxyEndpointPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (request.permission.name === 'kubernetes.proxy') {
      return {
        result: AuthorizeResult.DENY,
      };
    }
    return { result: AuthorizeResult.ALLOW };
  }
}
```

would leverage the permission framework to return the following response:

```json
{
  "error": {
    "name": "NotAllowedError"
  }
}
```

even if a valid ID token was attached that a cluster would authorize.

## Attribute-based access control

`kubernetes.proxy` is a resource permission with resource type
`kubernetes-proxy-request`. The proxy parses each request's HTTP method, path,
and query string into attributes: the target cluster, namespace, plural
resource type, Kubernetes API verb, and a high-level action category
(`read`, `write`, `delete`, or `exec`).

A permission policy can return a conditional decision, and the proxy evaluates
that decision against those attributes. This policy allows read requests for
the `production` cluster:

```typescript
import { RESOURCE_TYPE_KUBERNETES_PROXY } from '@backstage/plugin-kubernetes-common';
import {
  kubernetesConditions,
  createKubernetesProxyConditionalDecision,
} from '@backstage/plugin-kubernetes-backend';
import {
  AuthorizeResult,
  isResourcePermission,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';

class KubernetesReadOnlyProxyPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (
      isResourcePermission(request.permission, RESOURCE_TYPE_KUBERNETES_PROXY)
    ) {
      return createKubernetesProxyConditionalDecision(request.permission, {
        allOf: [
          kubernetesConditions.isAction({ actions: ['read'] }),
          kubernetesConditions.isCluster({ clusters: ['production'] }),
        ],
      });
    }
    return { result: AuthorizeResult.ALLOW };
  }
}
```

`@backstage/plugin-kubernetes-backend` exports `kubernetesConditions` and
`createKubernetesProxyConditionalDecision` for permission policies. These
conditions are available:

| Condition                             | Registered rule    | Matches                                                                                                                                              |
| ------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kubernetesConditions.isCluster`      | `IS_CLUSTER`       | Resolved target cluster name. Exact, case-sensitive match — same as proxy cluster resolution.                                                        |
| `kubernetesConditions.isNamespace`    | `IS_NAMESPACE`     | Namespace from the API path, when the request has one. The comparison ignores letter case.                                                           |
| `kubernetesConditions.isResourceType` | `IS_RESOURCE_TYPE` | Plural resource name, such as `pods` or `deployments`. The comparison ignores letter case.                                                           |
| `kubernetesConditions.isAction`       | `IS_ACTION`        | Action category: `read`, `write`, `delete`, or `exec`.                                                                                               |
| `kubernetesConditions.isVerb`         | `IS_VERB`          | Kubernetes API verb derived from the method, path, and query string, such as `get`, `list`, `watch`, or `patch`. The comparison ignores letter case. |

When the request includes a `Backstage-Kubernetes-Cluster` header, the proxy
checks that cluster name before it resolves the cluster. A denied name stays a
`403` response even when the name is not a configured cluster. When the header
is absent and only one cluster is configured, the proxy checks the resolved
cluster name.

Requests with a `proxy`, `exec`, `attach`, or `portforward` subresource, and
legacy path-prefix routes such as `/api/v1/proxy/...`, are classified as
`exec` (the path-prefix form uses verb `proxy`). Restrict them with
`kubernetesConditions.isAction({ actions: ['exec'] })`. Unsupported HTTP
methods and unparseable paths are denied.

A policy that returns `ALLOW` for `kubernetes.proxy` grants proxy access
without evaluating these attributes. Return a conditional decision when access
depends on the request.

Name the actions, resource types, namespaces, or clusters a caller may access.
For example, combine `kubernetesConditions.isAction({ actions: ['read'] })`
with `kubernetesConditions.isNamespace({ namespaces: ['team-a'] })`. A
conditional decision denies a request when its path cannot be parsed
unambiguously.

Cluster-scoped resources, including a list across all namespaces, have no
namespace attribute. `isNamespace` matches only requests that include a
namespace. Allow those cluster-scoped requests with a separate condition when
they should be permitted.

### Frontend checks

Frontend code that gates UI on `kubernetes.proxy` (for example pod logs) must
pass a `resourceRef` set to the **target cluster name** — the same value used in
the `Backstage-Kubernetes-Cluster` header. That resolves to a cluster-only
permission resource (`kind: 'cluster'`), so `RequirePermission` /
`usePermission` currently support only cluster-scoped conditions such as
`isCluster`. Treat permission errors as not granted. Path-based rules
(`isNamespace`, `isResourceType`, `isAction`, `isVerb`) require a
`kind: 'request'` resource and are enforced when the proxy authorizes the
actual request, not by frontend gates.

```tsx
import { RequirePermission } from '@backstage/plugin-permission-react';
import { kubernetesProxyPermission } from '@backstage/plugin-kubernetes-common';

<RequirePermission
  permission={kubernetesProxyPermission}
  resourceRef={clusterName}
>
  {/* e.g. pod logs UI */}
</RequirePermission>;
```

For more background on conditional policies, see
[Writing a policy](../../permissions/writing-a-policy.md).

## Other known limitations

The proxy as it was released in [Backstage 1.9](../../releases/v1.9.0-changelog.md)
has a known bug:

- [#15901](https://github.com/backstage/backstage/issues/15901) - it cannot
  reliably target clusters who share the same name with another located cluster.
