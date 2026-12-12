# user-settings

Welcome to the user-settings plugin!

## About the plugin

This plugin provides a sidebar item that displays the signed-in user's profile picture and name, and a settings page where the user can control different settings across the app.

It also provides a `UserSettingsStorage` implementation of the `StorageApi`, to
be used in the frontend as a persistent alternative to the builtin `WebStorage`.
See the [User Settings Backend](https://backstage.io/docs/features/user-settings/backend)
guide for installation instructions.

## Installation

```bash
# From your Backstage root directory
yarn --cwd packages/app add @backstage/plugin-user-settings
```

Once installed, the plugin is automatically available in your app through the default feature discovery. For more details and alternative installation methods, see [installing plugins](https://backstage.io/docs/frontend-system/building-apps/installing-plugins).

## Documentation

See [User Settings](https://backstage.io/docs/features/user-settings/frontend) for wiring the plugin into an app that uses the old frontend system, customizing authentication providers, and adding or replacing tabs.
