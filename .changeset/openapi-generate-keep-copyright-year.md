---
'@backstage/repo-tools': patch
---

Regenerating OpenAPI server and client files no longer changes the copyright year in their headers when nothing else in the file changed, and no longer leaves an empty `//` comment after the header when the copyright lint rule inserts the header instead of replacing the first comment.
