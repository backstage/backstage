---
'@backstage/plugin-catalog-backend-module-gitlab': patch
---

Fixed the `GitlabDiscoveryEntityProvider` ignoring push events when `entityFilename` contains a directory, for example `.backstage/catalog-info.yaml`. When `entityFilename` contains a directory, files in pushed commits are now matched against the full path from the repository root, so nested copies such as `services/a/.backstage/catalog-info.yaml` are not picked up. Plain filenames like `catalog-info.yaml` behave as before.
