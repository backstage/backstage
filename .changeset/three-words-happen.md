---
'@backstage/cli-module-test-jest': patch
'@backstage/cli-module-build': patch
'@backstage/cli-module-auth': patch
'@backstage/plugin-catalog-backend': patch
'@backstage/repo-tools': patch
'@backstage/cli': patch
'@backstage/ui': patch
---

The catalog backend now uses Node.js's built-in glob implementation for `file:` location patterns, and the CLI login command uses it to discover app configuration files. Uses of `glob` elsewhere have also been replaced with Node.js glob matching, and dependencies have been removed from packages that did not use it.
