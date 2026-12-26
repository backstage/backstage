---
'@backstage/backend-test-utils': minor
---

`mockCredentials.user`, `mockCredentials.user.token` and `mockCredentials.limitedUser.token` now accept a `clientId` option, for testing requests made by an OAuth client on behalf of a user. The mock auth service keeps it in the tokens that it issues. `mockCredentials.user.token` also no longer ignores its options when called without a user entity ref.
