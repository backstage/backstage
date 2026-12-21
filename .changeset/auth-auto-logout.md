---
'@backstage/plugin-auth': patch
---

Added the opt-in `app-root-element:auth/auto-logout` extension for the new frontend system. Enable it in `app.extensions` and set `idleTimeoutMinutes` and `promptBeforeIdleSeconds` in its `config` to control when inactive users are warned and signed out.
