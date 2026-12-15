---
'@backstage/backend-defaults': patch
'@backstage/cli-module-build': patch
'@backstage/repo-tools': patch
'@backstage/plugin-scaffolder-node': patch
---

Updated the `tar` dependency to version 8, which fixes a number of security issues in reading and extracting archives. The produced archives are unchanged.
