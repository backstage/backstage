---
'@backstage/plugin-bitbucket-cloud-common': patch
---

Added `BitbucketCloudClient.withSignal`, which returns a client that aborts its requests when the given `AbortSignal` is aborted.
