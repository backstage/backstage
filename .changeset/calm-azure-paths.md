---
'@backstage/integration': patch
'@backstage/backend-defaults': patch
---

Fixed relative URLs in Azure DevOps repositories being percent-encoded twice when a folder or file name contains spaces or other special characters, which made reads fail with a not found error. This also fixes the URLs of files found through wildcard searches.
