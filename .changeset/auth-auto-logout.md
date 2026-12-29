---
'@backstage/plugin-auth': patch
---

Added the opt-in `app-root-element:auth/auto-logout` extension for the new frontend system. Enable it in `app.extensions`. By default, users are signed out after 15 minutes of inactivity and see a warning for the final 10 seconds. Set `idleTimeoutMinutes` and `promptBeforeIdleSeconds` in its `config` to control when inactive users are warned and signed out. Use the exported `authTranslationRef` to translate the warning dialog.
