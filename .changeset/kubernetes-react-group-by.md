---
'@backstage/plugin-kubernetes-react': patch
---

The `Cluster` component accepts an optional `groupBy` prop that groups the cluster's resources into collapsible sections. Use `namespace` for one section per namespace, with pod and error counts, or `type` for Workloads, Networking, Configuration and Storage sections. Also fixed uneven spacing between the resources listed in a cluster.
