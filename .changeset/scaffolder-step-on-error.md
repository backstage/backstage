---
'@backstage/plugin-scaffolder-backend': minor
'@backstage/plugin-scaffolder-common': minor
---

Template steps can now define an `onError` message. If the step fails, the rendered message replaces the error shown to the user, while the original error is still written to the step log. The message supports the same templating syntax as `input` and `if`.
