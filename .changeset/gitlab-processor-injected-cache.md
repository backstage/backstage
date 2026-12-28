---
'@backstage/plugin-catalog-backend-module-gitlab': minor
---

`GitLabDiscoveryProcessor` is deprecated in favor of `GitlabDiscoveryEntityProvider`. Migrate `catalog.locations` entries of type `gitlab-discovery` to `catalog.providers.gitlab`.

**BREAKING**: `GitLabDiscoveryProcessor.fromConfig` now requires a `cache` option. When registering the processor in a catalog backend module, inject `coreServices.cache` and pass it to the processor:

```ts
catalog.addProcessor(
  GitLabDiscoveryProcessor.fromConfig(config, { cache, logger }),
);
```

Applications that create the processor directly must also supply a `CacheService`. The default GitLab entity-provider module is unchanged. The GitLab module no longer depends on `@backstage/backend-defaults`.

When a catalog backend module injects `coreServices.cache`, the first scan may revisit all matching projects because the previous cache checkpoint is not reused. See the updated [GitLab discovery guide](https://backstage.io/docs/integrations/gitlab/discovery/) for the full module example.
