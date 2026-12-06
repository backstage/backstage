---
'@backstage/plugin-notifications-backend-module-email': patch
---

Skipped recipients are now logged as counts. The warnings for invalid and denylisted addresses, and the debug line for addresses outside `allowedEmailDomains`, no longer include the address itself, and neither do the lines written when an email is sent or fails to send.
