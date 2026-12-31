---
'@backstage/plugin-auth-react': patch
---

Added a Backstage UI `SignInPage` for the new frontend system. Use `provider` for a single authentication provider with optional automatic sign-in or `providers` to offer a choice of providers, including guest access. Customize the built-in messages with `authReactTranslationRef`. When auto logout is enabled, new sign-ins and successful sign-outs reset the inactivity timer. Restored sessions keep their previous activity time.
