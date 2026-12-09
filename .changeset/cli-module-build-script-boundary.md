---
'@backstage/cli-module-build': patch
---

`repo build` no longer treats scripts such as `backstage-cli package build-something` as `package build` scripts. The word-boundary check lives in `@backstage/cli-node` and is shared with `repo lint`.
