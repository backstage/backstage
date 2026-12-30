# @backstage/create-app

This CLI creates a Backstage app. To use a custom template, pass `--template-path <directory>`.

You can use the flag `--skip-install` to skip the install.

Apps use Yarn by default. pnpm support is experimental. Pass `--package-manager pnpm` to create a pnpm workspace instead, with a `pnpm-workspace.yaml` file in place of the Yarn configuration. pnpm is also selected when the command runs through pnpm, as with `pnpm create @backstage/app`, except for a custom template from `--template-path`, which only uses pnpm with `--package-manager pnpm`. The `--legacy` template only supports Yarn. pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required.

## Usage

With `npx`:

```sh
npx @backstage/create-app
```

With a local clone of this repo, from the main `create-app/` folder, run:

```sh
yarn install
yarn backstage-create-app
```

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs/)
