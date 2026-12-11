---
'@backstage/plugin-app': patch
---

Added a `pseudoLocalization` configuration option to the `api:app/app-language` extension. When enabled, the `en-XA` language is added to the language picker. In this language, every translatable message is shown with accented characters, extra length, and surrounding brackets, so text that can't be translated yet stands out.
