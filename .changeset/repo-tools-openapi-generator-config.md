---
'@backstage/repo-tools': patch
---

OpenAPI client and server generation now uses the generator version pinned by `@backstage/repo-tools` regardless of the working directory. This also prevents the generator from creating an unexpected `openapitools.json` in the calling package.
