---
'@backstage/cli-module-translations': patch
---

The `translations export` command now prefers the main entry point of a package over `/alpha` when a translation ref is exported from both. The generated manifest, and the resources module created by `translations import`, only reference `/alpha` for translation refs that are not available from a stable entry point.
