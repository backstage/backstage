---
'@backstage/plugin-kubernetes-backend': patch
---

The `backstage.io/kubernetes-namespace` annotation now accepts a comma-separated list of namespaces. Resources are fetched from each listed namespace, so entities deployed to several namespaces can be shown without cluster-wide list permissions.
