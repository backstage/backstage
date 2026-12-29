---
'@backstage/frontend-plugin-api': minor
---

Added `useTranslationRefTuple` and `useTranslationRefTuples` to resolve individual messages and groups of messages that need no formatting values. Set `defaultMessage` on a tuple to override its text when English (`en`) is selected without changing fallbacks in other languages.
