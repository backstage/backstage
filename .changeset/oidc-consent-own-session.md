---
'@backstage/plugin-auth-backend': patch
---

Authorization sessions can now only be approved or rejected from the user's own session. Requests to the approval and rejection endpoints that are authenticated with a user token that was issued to an OAuth client are denied, which prevents a client from obtaining a token for another client on behalf of the user.
