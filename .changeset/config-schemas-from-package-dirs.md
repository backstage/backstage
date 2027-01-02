---
'@backstage/backend-defaults': patch
'@backstage/backend-dynamic-feature-service': patch
---

The configuration schemas of the packages in your project are now read from the directories of the packages. Secrets that those packages declare are therefore also redacted from the logs when the packages can't be resolved by name, for example with pnpm and `hoist: false`.
