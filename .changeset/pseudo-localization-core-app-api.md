---
'@backstage/core-app-api': patch
---

Added pseudo-localization support for testing translations. Set `pseudoLocalization: true` in the `__experimentalTranslations` option of `createApp` to add the `en-XA` language to the language picker. In this language, every translatable message is shown with accented characters, extra length, and surrounding brackets, so text that can't be translated yet stands out.
