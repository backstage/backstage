---
'@backstage/plugin-scaffolder-backend-module-confluence-to-markdown': patch
---

The `confluence:transform:markdown` action now uses the Confluence Cloud REST API v2, since Atlassian has removed the v1 endpoints the action relied on. Confluence Data Center and Server, which don't provide the v2 API, keep using the v1 API automatically. No configuration changes are needed.
