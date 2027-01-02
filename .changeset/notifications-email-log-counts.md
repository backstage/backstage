---
'@backstage/plugin-notifications-backend-module-email': patch
---

Skipped recipients are now logged as counts. The warnings for invalid addresses and addresses in `denylistEmailAddresses`, and the debug line for addresses outside `allowedEmailDomains`, no longer include the address itself, and neither do the lines written when emails are sent. A failed send now logs the error's name, code and SMTP response code instead of its message, which can echo the recipient. Each of these lines names the notification's id, and the recipient's entity ref where the notification has one, so an admin can still trace a bad address.
