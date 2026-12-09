---
'@backstage/plugin-auth-node': minor
---

**BREAKING**: Sign-in resolver factory option schemas must validate synchronously via Standard Schema and provide draft-07 metadata via Standard JSON Schema. If you author a resolver with Zod, use `zod@^4.2.0` and import `z` from `zod`. Existing sign-in resolver configuration in `app-config.yaml` stays the same.
