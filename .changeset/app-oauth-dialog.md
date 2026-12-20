---
'@backstage/plugin-app': patch
---

The OAuth login dialog now uses Backstage UI and disables login buttons while a provider sign-in is in progress. After rejecting all requests, you can start a new login even if the previous sign-in popup is still open.
