---
'@backstage/create-app': patch
---

New apps now use Yarn 4.18.1, the version that the Backstage repository uses, instead of 4.13.0. They also get `node-gyp` `^12.0.0` instead of `^10.0.0`, in both the root and the backend package, and `cross-env` `^10.0.0` instead of `^7.0.0` in the app package. The `@yarnpkg/core` resolution to 4.9.1 is removed. It worked around the broken 4.9.2 release, which 4.9.3 fixes, and it held back `@backstage/cli-module-package-manager-yarn`, which requires `^4.9.3`.

To apply this to an existing app, remove the resolution from the root `package.json`:

```diff
   "resolutions": {
-    "@yarnpkg/core": "4.9.1",
```

Then update Yarn and the dependencies:

```bash
yarn set version 4.18.1
yarn add --dev node-gyp@^12.0.0
yarn workspace backend add node-gyp@^12.0.0
yarn workspace app add --dev cross-env@^10.0.0
```
