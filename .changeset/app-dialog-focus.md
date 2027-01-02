---
'@backstage/plugin-app': patch
---

Fixed a bug where the first `dialog.update()` call on a dialog opened with JSX could reset form values and keyboard focus.
