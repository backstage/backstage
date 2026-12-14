---
'@backstage/plugin-auth-node': patch
---

The `issueToken` method of the sign-in resolver context now accepts `sub` and `ent` directly, along with `tokenClaims`, which are included in every token issued for the user, and `userInfo`, which is only available through the user info endpoint. Passing these through the `claims` object is deprecated, but still supported with the previous behavior, and can be combined with `tokenClaims` and `userInfo`.
