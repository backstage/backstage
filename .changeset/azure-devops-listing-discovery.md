---
'@backstage/plugin-catalog-backend-module-azure': patch
---

Added a `discoveryMethod` option to the Azure DevOps entity provider. Set it to `listing` to discover catalog files by listing repositories through the Azure DevOps REST API instead of using Code Search. Listing works without the Code Search extension, doesn't need `branch` to be a searchable branch, and isn't limited by how many results Code Search can return. Forked repositories, which Code Search doesn't index, are skipped unless you set the new `includeForkedRepos` option to `true`. Wildcards in `path` are not supported with `listing`.
