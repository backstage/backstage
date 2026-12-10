---
'@backstage/plugin-scaffolder-backend': minor
'@backstage/plugin-scaffolder-common': minor
---

Template steps can now define an `onError` message. When the step fails, the rendered message is shown to the user instead of the error thrown by the action, while the original error is still written to the step log. The message supports the same templating syntax as `input` and `if`.
