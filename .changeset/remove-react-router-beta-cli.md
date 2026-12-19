---
'@backstage/cli-module-build': patch
'@backstage/cli-module-migrate': patch
---

React Router v6 beta is no longer supported. Starting an app that has it installed now fails with a pointer to the [React Router stable migration](https://backstage.io/docs/tutorials/react-router-stable-migration) instead of printing a deprecation warning, and `migrate react-router-deps` now sets the peer dependency range to `^6.3.0`.
