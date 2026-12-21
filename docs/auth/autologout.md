---
id: autologout
title: Auto Logout
description: This section describes how to setup the Auto Logout mechanism in Backstage
---

This section describes how to setup the Auto Logout mechanism in Backstage in case your organization needs it.

## Summary

The Auto Logout feature is an optional added security to Backstage, designed to automatically log out users after a preconfigured duration of inactivity. This capability helps to effectively mitigate the risks associated with unauthorized access through abandoned sessions, especially in shared device scenarios.

The Auto Logout mechanism actively tracks user activity such as mouse movements, clicks, key pressing, and taps. If the system detects no activity over a set time span (idle timeout), it invalidates the user session and redirects to the login page.
If a user closes all Backstage tabs, the app checks the time since their last activity when they return. By default, it signs them out then if the idle timeout has elapsed.

This feature is particularly beneficial if your application should comply with internal policies within your organization that may require automatic logout after a specific period of inactivity.

## Quick start

In the new frontend system, install `@backstage/plugin-auth` in your app and enable its auto logout extension. The extension is disabled by default.

```yaml title="app-config.yaml"
app:
  extensions:
    - app-root-element:auth/auto-logout: true

auth:
  autologout:
    idleTimeoutMinutes: 30
```

Set the timeout to suit your app. Without an explicit timeout, users are signed out after 30 seconds of inactivity.

If you already render `AutoLogout` in your app root, remove it when you enable the extension to avoid running two idle timers. Move any props to `auth.autologout`.

### Old frontend system

In the old frontend system, render `AutoLogout` inside your app root in `App.tsx`.

```tsx
import { AutoLogout } from '@backstage/core-components';

export default app.createRoot(
  <>
    <AutoLogout idleTimeoutMinutes={30} />
    <AppRouter>
      <Root>{routes}</Root>
    </AppRouter>
  </>,
);
```

## Configuration

Settings in `auth.autologout` take precedence over props passed to `AutoLogout`. The `enabled` setting controls an installed component or enabled extension. It does not activate the extension on its own.

| Configuration Key                         | Component Property        | Description                                                                                                                                                                                                                       | Allowed Values   | Default Value               |
| ----------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------- |
| `auth.autologout.enabled`                 | `enabled`                 | Enable/disable the Auto Logout feature.                                                                                                                                                                                           | `true`/`false`   | Default is enabled (`true`) |
| `auth.autologout.idleTimeoutMinutes`      | `idleTimeoutMinutes`      | Sets the idle time (in minutes) after which the user will be logged out.                                                                                                                                                          | `>= 0.5` minutes | `0.5`                       |
| `auth.autologout.promptBeforeIdleSeconds` | `promptBeforeIdleSeconds` | Determines the time (in seconds) prior to idle state when a prompt will appear. A value of 0 disables the prompt. This must be less than the idle timeout converted to seconds.                                                   | `>= 0` seconds   | `10`                        |
| `auth.autologout.useWorkerTimers`         | `useWorkerTimers`         | Use web worker timers instead of main thread timers. This can be beneficial if the browser is terminating timers in inactive tabs, like those used by auto logout. In case of browser incompatibility, try setting this to false. | `true`/`false`   | `true`                      |
| `auth.autologout.logoutIfDisconnected`    | `logoutIfDisconnected`    | Check for inactivity when a user returns after closing all Backstage tabs. If the time since their last activity exceeds `idleTimeoutMinutes`, sign them out on return.                                                           | `true`/`false`   | `true`                      |
