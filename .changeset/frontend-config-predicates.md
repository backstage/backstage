---
'@backstage/frontend-app-api': patch
---

Extension, plugin and module `if` predicates can now check frontend app config. A predicate key `config.<path>` is matched against the config value at `<path>`, for example `if: { 'config.myPlugin.beta.enabled': true }`, and works with the usual operators such as `$exists`, `$in`, `$all`, `$any` and `$not`. Only config paths named in predicates are read, synchronously, so config conditions don't delay app startup.
