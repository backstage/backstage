---
'@backstage/cli': minor
---

Remove the default `types` array (`node`, `jest`, `webpack-env`) from the shared TypeScript base config in `@backstage/cli/config/tsconfig.json`, so that each TypeScript program only loads the ambient type packages that it needs. This is a breaking change for projects that extend the shared base config without declaring their own `types`: after upgrading, global types such as `process` or Jest test globals will no longer be available. To migrate, add a `types` array to your `tsconfig.json` compiler options, for example `\"types\": [\"node\", \"jest\"]`, listing the ambient type packages that your project uses; include `webpack-env` if your frontend code relies on `require.context` or other webpack globals. Newly created apps from `@backstage/create-app` and packages scaffolded by `backstage-cli new` are unaffected.
