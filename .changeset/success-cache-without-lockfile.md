---
'@backstage/cli-module-eslint': patch
'@backstage/cli-module-test-jest': patch
'@backstage/cli-node': patch
---

When the success cache is enabled but the lockfile can't be read, `repo lint`, `repo test`, and `repo run` now warn and run without the cache instead of failing.
