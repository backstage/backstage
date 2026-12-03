---
'@backstage/plugin-catalog-backend-module-gitlab': patch
---

Fixed the `GitlabDiscoveryEntityProvider` ignoring push events when `entityFilename` contains a directory, for example `.backstage/catalog-info.yaml`. Files in pushed commits are now matched against the full configured path instead of only their basename.
