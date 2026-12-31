> For the complete documentation index, see [llms.txt](/llms.txt)

# User Settings

> Customizing the settings page where users manage their profile, sign-in providers, and preferences

The User Settings plugin adds a settings page where signed-in users can manage their own settings across your Backstage app. It also adds a sidebar item that shows the user's profile picture and name and links to the settings page.

The settings page has three tabs by default:

- **General**: The user's profile and identity, and appearance preferences such as the theme, language, and sidebar pinning.
- **Authentication Providers**: The authentication providers configured in `app-config.yaml`, where the user can sign in to and out of each provider.
- **Feature Flags**: The feature flags of the app, which the user can toggle for themselves.

New apps created with `@backstage/create-app` already include the settings page and its backend, so you don't need to install anything. This guide shows how to customize the page for your users.

:::note
This guide is written for the new frontend system. If your app uses the old frontend system, see the [`@backstage/plugin-user-settings` README](https://github.com/backstage/backstage/tree/master/plugins/user-settings#old-frontend-system) instead.
:::

## Where settings are stored

By default, settings are stored per user in the Backstage backend rather than in the browser, so they follow users across browsers and devices. The `@backstage/plugin-app-module-user-settings` module sets this up, and the `@backstage/plugin-user-settings-backend` plugin stores the settings. When the [signals plugin](https://backstage.io/docs/notifications.md#optional-add-signals) is installed, as it is in new apps, a change made in one session shows up in the user's other open sessions right away.

## Adding a settings tab

Each tab on the settings page is a `SubPageBlueprint` extension of the `user-settings` plugin. To add your own tab, create a frontend module for the `user-settings` plugin that provides a sub-page.

First, create the content of the tab:

```tsx title="packages/app/src/modules/userSettings/AdvancedSettings.tsx"
import { Content, InfoCard } from '@backstage/core-components';

export function AdvancedSettings() {
  return (
    <Content>
      <InfoCard title="Advanced">
        Settings that most users don't need to change.
      </InfoCard>
    </Content>
  );
}
```

Then create a module that adds the tab to the settings page:

```tsx title="packages/app/src/modules/userSettings/index.tsx"
import {
  createFrontendModule,
  SubPageBlueprint,
} from '@backstage/frontend-plugin-api';

export const userSettingsModule = createFrontendModule({
  pluginId: 'user-settings',
  extensions: [
    SubPageBlueprint.make({
      name: 'advanced',
      params: {
        path: 'advanced',
        title: 'Advanced',
        loader: () =>
          import('./AdvancedSettings').then(m => <m.AdvancedSettings />),
      },
    }),
  ],
});
```

Finally, install the module in your app by adding it to the `features` of `createApp`:

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { userSettingsModule } from './modules/userSettings';

const app = createApp({
  features: [userSettingsModule],
});
```

The new tab is available at `/settings/advanced`, so you can link to it directly. For more about modules, see [creating a frontend module](https://backstage.io/docs/frontend-system/architecture/extension-overrides.md#creating-a-frontend-module).

Other plugins can also contribute tabs this way. For example, the notifications plugin provides a card that you can add as a [notification settings tab](https://backstage.io/docs/notifications.md#user-specific-notification-settings).

## Customizing the Authentication Providers tab

By default, the Authentication Providers tab lists the providers configured in `app-config.yaml`. To show your own list instead, attach an extension to the `providerSettings` input of the `sub-page:user-settings/auth-providers` extension, and add it to your `user-settings` module:

```tsx title="packages/app/src/modules/userSettings/index.tsx"
import {
  coreExtensionData,
  createExtension,
  createFrontendModule,
} from '@backstage/frontend-plugin-api';
import { MyAuthProviders } from './MyAuthProviders';

const customProviderSettings = createExtension({
  name: 'custom-provider-settings',
  attachTo: {
    id: 'sub-page:user-settings/auth-providers',
    input: 'providerSettings',
  },
  output: [coreExtensionData.reactElement],
  factory: () => [coreExtensionData.reactElement(<MyAuthProviders />)],
});

export const userSettingsModule = createFrontendModule({
  pluginId: 'user-settings',
  extensions: [customProviderSettings],
});
```

The provider list is rendered inside a Material UI [`<List>`](https://v4.mui.com/components/lists/), so the element you provide must be valid inside one, such as one or more `<ListItem>` elements.

## Hiding a tab

You can hide any of the default tabs by disabling its extension in `app-config.yaml`. For example, to hide the Feature Flags tab:

```yaml title="app-config.yaml"
app:
  extensions:
    - sub-page:user-settings/feature-flags: false
```

The default tabs are `sub-page:user-settings/general`, `sub-page:user-settings/auth-providers`, and `sub-page:user-settings/feature-flags`. For more about this configuration, see [configuring extensions](https://backstage.io/docs/frontend-system/building-apps/configuring-extensions.md).
