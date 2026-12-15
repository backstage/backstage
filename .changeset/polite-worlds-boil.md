---
'@backstage/plugin-notifications': minor
---

**BREAKING**: Added a Notifications tab to the User Settings page for managing notification settings. Apps that added their own notifications sub-page to the User Settings page at path `notifications` will see the page fail with a duplicate key error. At a different path they get a duplicate tab. Either disable the built-in tab via `sub-page:notifications/settings: false` in `app.extensions`, or remove the custom sub-page. Also fixed channel alignment in the settings table.
