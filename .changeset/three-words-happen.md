---
'@backstage/cli-module-test-jest': patch
'@backstage/cli-module-build': patch
'@backstage/cli-module-auth': patch
'@backstage/plugin-catalog-backend': patch
'@backstage/repo-tools': patch
'@backstage/cli': patch
'@backstage/ui': patch
---

Some packages falsely stated `glob` as a depenendency. These are removed. Where it was used, it has been replace with NodeJS File System glob matching
