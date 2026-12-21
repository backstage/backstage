---
'@backstage/frontend-plugin-api': minor
---

Feature flags declared with `createFrontendPlugin` and `createFrontendModule` can now use a translation ref message as their `description`, for example `description: myTranslationRef('featureFlags.myFlag')`. The `FeatureFlag` type has a new optional `descriptionTranslation` field that carries the message reference, while `description` remains a plain string.
