---
id: frontend
title: User Settings
sidebar_label: Frontend
description: Letting users control settings across your Backstage app with the User Settings plugin
---

The User Settings plugin, `@backstage/plugin-user-settings`, adds a settings page where signed-in users can control settings across the app. It also provides a sidebar item that shows the profile picture and name of the signed-in user, and links to the settings page.

By default the settings page has three tabs:

- **General**: The user's profile and identity, and appearance preferences such as the theme, language, and sidebar pinning.
- **Authentication Providers**: The authentication providers configured in `app-config.yaml`, where the user can sign in to and out of each provider.
- **Feature Flags**: The feature flags of the app, which the user can toggle for their own browser.

The plugin also provides `UserSettingsStorage`, an implementation of the `StorageApi` that persists settings in the backend instead of the local storage of a single browser. See [User Settings Backend](https://backstage.io/docs/features/user-settings/backend) for how to set it up.

## Installation

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-user-settings
```

Once installed, the plugin is automatically available in your app through the default feature discovery. For more details and alternative installation methods, see [installing plugins](../../frontend-system/building-apps/05-installing-plugins.md).

## Old frontend system

If your app uses the old frontend system, you need to wire the plugin into your app manually. If you are on the new frontend system, you can skip this section.

### Add the sidebar item and settings page

Add the item to the sidebar:

```tsx title="packages/app/src/components/Root/Root.tsx"
import { Settings as SidebarSettings } from '@backstage/plugin-user-settings';

<SidebarPage>
  <Sidebar>
    <SidebarSettings />
  </Sidebar>
</SidebarPage>;
```

Add the page to the app routes:

```tsx title="packages/app/src/App.tsx"
import { UserSettingsPage } from '@backstage/plugin-user-settings';

const AppRoutes = () => (
  <Routes>
    <Route path="/settings" element={<UserSettingsPage />} />
  </Routes>
);
```

### Customize authentication providers

By default, the Authentication Providers tab lists the providers configured in `app-config.yaml`. To supply your own list, use the `providerSettings` prop:

```tsx title="packages/app/src/App.tsx"
const MyAuthProviders = () => (
  <ListItem>
    <ListItemText primary="example" />
    <ListItemSecondaryAction>{someAction}</ListItemSecondaryAction>
  </ListItem>
);

const AppRoutes = () => (
  <Routes>
    <Route
      path="/settings"
      element={<UserSettingsPage providerSettings={<MyAuthProviders />} />}
    />
  </Routes>
);
```

The list of providers is rendered within a Material UI [`<List>`](https://v4.mui.com/components/lists/), so the element you provide must be valid inside one.

### Add tabs

To add more tabs for your users, pass `SettingsLayout.Route` components as children of the `UserSettingsPage` route. The path of each tab is a child of the settings path. In the following example the tab is available at `/settings/advanced`, so you can link to it directly:

```tsx title="packages/app/src/App.tsx"
import {
  SettingsLayout,
  UserSettingsPage,
} from '@backstage/plugin-user-settings';

<Route path="/settings" element={<UserSettingsPage />}>
  <SettingsLayout.Route path="/advanced" title="Advanced">
    <AdvancedSettings />
  </SettingsLayout.Route>
</Route>;
```

To keep the UI of all tabs consistent, use a component structure similar to the other tabs. The [example app](https://github.com/backstage/backstage/blob/master/packages/app-legacy/src/components/advancedSettings/AdvancedSettings.tsx) contains an example of an extra tab.

### Replace the layout

To change the layout altogether, create a custom settings page, for example in `packages/app/src/components/settings/settingsPage.tsx`:

```tsx title="packages/app/src/components/settings/settingsPage.tsx"
import {
  SettingsLayout,
  UserSettingsGeneral,
} from '@backstage/plugin-user-settings';
import { AdvancedSettings } from './advancedSettings';

export const settingsPage = (
  <SettingsLayout>
    <SettingsLayout.Route path="general" title="General">
      <UserSettingsGeneral />
    </SettingsLayout.Route>
    <SettingsLayout.Route path="advanced" title="Advanced">
      <AdvancedSettings />
    </SettingsLayout.Route>
  </SettingsLayout>
);
```

Then register it as the child of the settings route in `packages/app/src/App.tsx`:

```tsx title="packages/app/src/App.tsx"
import { settingsPage } from './components/settings/settingsPage';

const routes = (
  <FlatRoutes>
    <Route path="/settings" element={<UserSettingsPage />}>
      {settingsPage}
    </Route>
  </FlatRoutes>
);
```
