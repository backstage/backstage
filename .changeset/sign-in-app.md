---
'@backstage/plugin-app': patch
---

The default guest sign-in page now uses Backstage UI. Move any `signIn.*` translation overrides from the `core-components` namespace to `auth-react` using `authReactTranslationRef` from `@backstage/plugin-auth-react`.
