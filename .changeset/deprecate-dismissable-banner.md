---
'@backstage/core-components': patch
---

Deprecated `DismissableBanner` and `DismissableBannerClassKey`. Use `Alert` from `@backstage/ui` with a dismiss button in `customActions`. To remember dismissals in this browser, store each banner ID under a plugin-specific key in `localStorage`. Previously dismissed banners may reappear when switching storage.
