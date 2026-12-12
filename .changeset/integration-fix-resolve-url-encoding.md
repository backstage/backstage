---
'@backstage/integration': patch
---

Fixed resolving root-relative URLs against a base URL that contains percent-encoded characters, such as `%20`.
