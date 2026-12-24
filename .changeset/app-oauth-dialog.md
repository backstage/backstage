---
'@backstage/plugin-app': patch
---

The OAuth login dialog now uses Backstage UI and the Dialog API. Only the most recent dialog in the stack is rendered. The login dialog retains pending sign-ins and errors while another dialog is open, and disables login buttons during sign-in. After rejecting all requests, you can start a new login even if the previous sign-in popup is still open.
