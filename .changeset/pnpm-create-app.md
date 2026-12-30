---
'@backstage/create-app': patch
---

Added experimental support for creating apps that use pnpm, with the new `--package-manager <yarn|pnpm>` option. pnpm is also picked when the command runs through pnpm, as with `pnpm create @backstage/app`. It requires pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later. Apps still use Yarn by default. See the [README](https://github.com/backstage/backstage/blob/master/packages/create-app/README.md) for details.
