---
'@backstage/plugin-auth-react': patch
---

Added `ProxiedSignInPage` and `ProxiedSignInPageProps` for apps behind an authenticating proxy. The page retrieves the existing session from the provider's `/refresh` endpoint without prompting the user to sign in again. It uses the app's loading indicator and shows a Backstage UI alert if sign-in fails. Use `authReactTranslationRef` to translate the alert title. Signing out clears the saved activity time for auto logout.
