---
'@backstage/integration': patch
---

Fixed GitLab file URLs for projects under a group named `blob`. Scoped URLs now use the `/-/blob/` separator to locate the project, ref, and file.
