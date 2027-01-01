---
'@backstage/create-app': patch
---

The sidebar logo of new apps now uses `Link` from `@backstage/ui`, since the previous one is deprecated and failed the deprecation check in the CI workflow of new apps. To make the check pass in an existing app, import `Link` from `@backstage/ui` in `packages/app/src/modules/nav/SidebarLogo.tsx`, and replace `to` with `href` and `underline="none"` with `standalone`.
