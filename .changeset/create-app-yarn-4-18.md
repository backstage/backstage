---
'@backstage/create-app': patch
---

New apps now use Yarn 4.18.1, the version that the Backstage repository uses, instead of 4.13.0. They also get `node-gyp` `^12.0.0` instead of `^10.0.0`, in both the root and the backend package, `cross-env` `^10.0.0` instead of `^7.0.0` in the app package, `better-sqlite3` `^13.2.0` instead of `^12.0.0`, and `embedded-postgres` `^18.6.0-beta.19` instead of `^18.3.0-beta.17`. The `@yarnpkg/core` resolution to 4.9.1 is removed. It worked around the broken 4.9.2 release, which 4.9.3 fixes, and it held back `@backstage/cli-module-package-manager-yarn`, which requires `^4.9.3`. The CI workflow of new apps no longer sets `registry-url`, which is only needed to publish packages.

To apply this to an existing app, remove the resolution from the root `package.json`:

```diff
   "resolutions": {
-    "@yarnpkg/core": "4.9.1",
```

Then update Yarn and the dependencies. Run `yarn install` before the other commands. It adds `enableScripts: true` and `approvedGitRepositories: ['**']` to `.yarnrc.yml`, which keeps install scripts and Git dependencies working as before. If `npmMinimalAgeGate` isn't set, it also adds it with the value `0`, which allows packages as soon as they are published. New apps use `3d`, together with `'@backstage/*'` under `npmPreapprovedPackages`:

```bash
yarn set version 4.18.1
yarn install
yarn add --dev node-gyp@^12.0.0
yarn workspace backend add node-gyp@^12.0.0
yarn workspace app add --dev cross-env@^10.0.0
```

New apps are stricter, and you may need to adjust this for the packages that you add:

- Install scripts are blocked with `enableScripts: false`. Nothing in a new app needs them. If you add a package that does, allow it under `dependenciesMeta` in the root `package.json`, with `"built": true`.
- Dependencies from Git repositories are blocked with `approvedGitRepositories: []`. To use one, add the URL from the error to the list, such as `https://github.com/org/repo.git`.

To do the same in an existing app, first update it to this Backstage release, which `embedded-postgres` needs to work without its install script on Linux. Then change the two settings in `.yarnrc.yml` and update the two packages that needed their install scripts before:

```bash
yarn workspace backend add better-sqlite3@^13.2.0
yarn add --dev embedded-postgres@^18.6.0-beta.19
```
