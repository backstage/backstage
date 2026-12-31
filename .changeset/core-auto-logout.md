---
'@backstage/core-components': patch
---

Deprecated `AutoLogout` and `AutoLogoutProps`. In the new frontend system, replace the component with the auth plugin's `app-root-element:auth/auto-logout` extension. Move timeout and timer settings from props or `auth.autologout` to the extension's `config`.
