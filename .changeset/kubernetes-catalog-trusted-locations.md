---
'@backstage/plugin-kubernetes-backend': minor
---

**BREAKING**: If you use the `catalog` cluster locator with clusters described in your own catalog files, or ingested by your own entity provider or processor, those clusters are now ignored until you list their locations in the new `trustedLocations` option. Clusters ingested by the GKE entity provider or the AWS EKS processor are not affected and need no configuration.

The catalog cluster locator only uses clusters from trusted catalog locations; clusters from any other location are ignored, and a warning is logged that names their location.

To keep using clusters from your own catalog files, list where they are read from:

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: catalog
      trustedLocations:
        - 'url:https://github.com/my-org/infra-catalog/*'
```
