---
'@backstage/ui': patch
---

Registered the `--bui-header-height` token in the global styles, so that the `no-unknown-bui-tokens` lint rule recognizes it. The value is the same as before.

**Affected components:** PluginHeader, FullPage
