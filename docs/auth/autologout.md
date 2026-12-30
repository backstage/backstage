---
id: autologout
title: Auto Logout
description: This section describes how to setup the Auto Logout mechanism in Backstage
---

This section describes how to setup the Auto Logout mechanism in Backstage in case your organization needs it.

## Summary

The Auto Logout feature is an optional added security to Backstage, designed to automatically log out users after a preconfigured duration of inactivity. This capability helps to effectively mitigate the risks associated with unauthorized access through abandoned sessions, especially in shared device scenarios.

The Auto Logout mechanism actively tracks user activity such as mouse movements, clicks, key pressing, and taps. If the system detects no activity over a set time span (idle timeout), it invalidates the user session and redirects to the login page.
If a user closes all Backstage tabs, the [app](../references/glossary.md#app) checks the time since their last activity when they return. By default, it signs them out then if the idle timeout has elapsed.

This feature is particularly beneficial if your application should comply with internal policies within your organization that may require automatic logout after a specific period of inactivity.

## Quick start

In the new frontend system, install `@backstage/plugin-auth` in your app and enable its auto logout extension. The extension is disabled by default.

```yaml title="app-config.yaml"
app:
  extensions:
    - app-root-element:auth/auto-logout:
        disabled: false
        config:
          idleTimeoutMinutes: 30
          promptBeforeIdleSeconds: 60
```

This example signs users out after 30 minutes of inactivity and warns them one minute before logout. Without an explicit timeout, users are signed out after 15 minutes.

Use `authTranslationRef` from `@backstage/plugin-auth` to translate the warning dialog.

`SignInPage` and `ProxiedSignInPage` from `@backstage/plugin-auth-react` clear the saved activity time on sign-out. `SignInPage` also clears it after a new interactive sign-in. If you use a custom sign-in page, remove `@backstage/autologout:lastSeenOnline` from local storage after successful sign-out or fresh sign-in. Keep it when silently restoring a session so the inactivity check can run.

## Extension configuration

| Setting                   | Description                                                                                                                                 | Default |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `idleTimeoutMinutes`      | Minutes of inactivity before signing out. The minimum is `0.5` (30 seconds).                                                                | `15`    |
| `promptBeforeIdleSeconds` | Seconds before logout to show the warning. Set to `0` to skip it. The value must be non-negative and less than the idle timeout in seconds. | `10`    |
| `useWorkerTimers`         | Use web workers to keep timers running in background tabs. Set to `false` if your browser has trouble running workers.                      | `true`  |
| `logoutIfDisconnected`    | Check for inactivity when a user returns after closing all Backstage tabs.                                                                  | `true`  |

### Migrating from the old frontend system

Remove `<AutoLogout />` from your app root when enabling the extension to avoid running two idle timers. Move the four settings above from `auth.autologout` or component props into the extension's `config`. If both specify a value, use the value from `auth.autologout` to preserve the old behavior. The extension ignores `auth.autologout`. If you relied on the old 30-second default, set `idleTimeoutMinutes` to `0.5` to keep it.

Use `disabled: false` for a previously enabled component. If you had `enabled: false`, leave the extension disabled. There is no `enabled` setting under `config`.

## Old frontend system

In the old frontend system, render `AutoLogout` inside your app root in `App.tsx`. The component accepts the same four settings as props and an optional `enabled` prop that defaults to `true`. Values in `auth.autologout` take precedence over props.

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
