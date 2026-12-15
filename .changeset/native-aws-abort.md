---
'@backstage/backend-defaults': patch
---

The S3 and CodeCommit URL readers now use the built-in `AbortController`, removing the direct dependency on `@aws-sdk/abort-controller`.
