---
'@backstage/plugin-auth': patch
---

Added an opt-in auto logout extension for the new frontend system. Enable `app-root-element:auth/auto-logout` in `app.extensions` and configure the inactivity timeout under `auth.autologout`.
