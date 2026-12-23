---
'@backstage/core-components': patch
---

`MarkdownContent` now uses current versions of its markdown and HTML sanitization libraries. Its props and rendered output are unchanged, except that links and images whose URL uses an unsafe protocol, such as `javascript:`, are now always removed, including when a custom `transformLinkUri` or `transformImageUri` returns one.
