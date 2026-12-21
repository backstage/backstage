---
'@backstage/core-components': patch
---

Deprecated `DismissableBanner` and `DismissableBannerClassKey`. Use `Alert` from `@backstage/ui` with a dismiss button in `customActions`. To preserve existing dismissals, keep the same banner IDs in the `dismissedBanners` array in the `notifications` storage bucket.
