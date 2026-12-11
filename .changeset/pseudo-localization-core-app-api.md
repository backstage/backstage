---
'@backstage/core-app-api': patch
---

Added pseudo-localization support for testing translations. Set `pseudoLocalization` in the `__experimentalTranslations` option of `createApp` to `true` to add a test variant of each available language to the language picker, such as `en-XA` and `de-XA`, or to a list of languages to add variants for only those. In these variants, every translatable message is shown with accented characters, extra length, and surrounding brackets, so text that can't be translated yet stands out. Messages without a translation in the selected language use the English text and are wrapped in `⟦…⟧` instead.
