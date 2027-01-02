# @backstage/plugin-devtools

## 0.1.47-next.2

### Patch Changes

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/core-components@0.18.18-next.2
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/ui@0.20.2-next.2
  - @backstage/core-compat-api@0.6.2-next.2
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/plugin-permission-react@0.5.9-next.1
  - @backstage/ui-devx@0.1.1-next.1

## 0.1.47-next.1

### Patch Changes

- e42c8c9: Updated the external dependencies table to use Backstage UI status icons for dependency health.
- Updated dependencies
  - @backstage/ui@0.20.2-next.1
  - @backstage/core-components@0.18.18-next.1
  - @backstage/plugin-devtools-common@0.1.30-next.0
  - @backstage/ui-devx@0.1.1-next.0
  - @backstage/core-compat-api@0.6.2-next.1
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/core-plugin-api@1.13.2-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/plugin-permission-react@0.5.9-next.0

## 0.1.47-next.0

### Patch Changes

- af08e22: Added `devToolsTranslationRef` to both the main and `/alpha` exports. The DevTools page title and its tab titles in the new frontend system can now be translated.
- 078968f: Declared the types of exported components explicitly, so that their published type declarations stay the same across TypeScript versions, including TypeScript 7. This has no effect on how the components are used.
- Updated dependencies
  - @backstage/core-components@0.18.18-next.0
  - @backstage/ui@0.20.2-next.0
  - @backstage/core-compat-api@0.6.2-next.0

## 0.1.46

### Patch Changes

- 4f96aa9: Migrated the scheduled tasks page in DevTools from Material UI to Backstage UI. You can still type a plugin ID that isn't in the configured list. Permission-denied indicators are keyboard accessible, and empty plugin results are exposed as status updates.
- 0ef6b91: Fixed README example to add new devtools tab by using SubPageBlueprints where it incorrectly used DevToolsContentBlueprint
- 578799a: Migrate ExternalDependenciesContent to use the Backstage UI (BUI) Table component
- 3dd223d: Removed unused runtime dependencies.
- Updated dependencies
  - @backstage/core-components@0.18.17
  - @backstage/ui@0.20.1
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/plugin-permission-react@0.5.8
  - @backstage/errors@1.4.1
  - @backstage/plugin-devtools-common@0.1.29
  - @backstage/core-compat-api@0.6.1
  - @backstage/core-plugin-api@1.13.1

## 0.1.46-next.1

### Patch Changes

- 0ef6b91: Fixed README example to add new devtools tab by using SubPageBlueprints where it incorrectly used DevToolsContentBlueprint
- Updated dependencies
  - @backstage/core-components@0.18.17-next.1
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/ui@0.20.1-next.0
  - @backstage/core-compat-api@0.6.1-next.1
  - @backstage/core-plugin-api@1.13.1-next.0
  - @backstage/plugin-permission-react@0.5.8-next.0

## 0.1.46-next.0

### Patch Changes

- 4f96aa9: Migrated the scheduled tasks page in DevTools from Material UI to Backstage UI. You can still type a plugin ID that isn't in the configured list. Permission-denied indicators are keyboard accessible, and empty plugin results are exposed as status updates.
- 578799a: Migrate ExternalDependenciesContent to use the Backstage UI (BUI) Table component
- Updated dependencies
  - @backstage/core-components@0.18.17-next.0
  - @backstage/core-compat-api@0.6.1-next.0

## 0.1.45

### Patch Changes

- ca1165d: Fixed an issue in `ScheduledTasksContent` where actual backend error messages (such as network or authorization errors) were discarded in favor of a hardcoded "No scheduled tasks found" message, and ensured the loading indicator is displayed while switching plugins.
- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/core-plugin-api@1.13.0
  - @backstage/core-components@0.18.16
  - @backstage/errors@1.4.0
  - @backstage/core-compat-api@0.6.0
  - @backstage/ui@0.20.0
  - @backstage/plugin-permission-react@0.5.7
  - @backstage/plugin-devtools-common@0.1.28

## 0.1.45-next.2

### Patch Changes

- ca1165d: Fixed an issue in `ScheduledTasksContent` where actual backend error messages (such as network or authorization errors) were discarded in favor of a hardcoded "No scheduled tasks found" message, and ensured the loading indicator is displayed while switching plugins.
- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/core-components@0.18.16-next.1
  - @backstage/ui@0.20.0-next.0
  - @backstage/core-compat-api@0.6.0-next.2
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/core-plugin-api@1.12.12-next.2
  - @backstage/plugin-permission-react@0.5.7-next.1
  - @backstage/plugin-devtools-common@0.1.28-next.0

## 0.1.45-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.5.17-next.1
  - @backstage/core-plugin-api@1.12.12-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.1

## 0.1.45-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0
  - @backstage/core-compat-api@0.5.17-next.0
  - @backstage/core-plugin-api@1.12.12-next.0
  - @backstage/core-components@0.18.16-next.0
  - @backstage/plugin-permission-react@0.5.7-next.0

## 0.1.44

### Patch Changes

- cde2e67: Migrated `InfoContent` component from Material UI to Backstage UI (BUI).
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/ui@0.19.0
  - @backstage/core-compat-api@0.5.16
  - @backstage/errors@1.3.2
  - @backstage/core-components@0.18.15
  - @backstage/core-plugin-api@1.12.11
  - @backstage/plugin-devtools-common@0.1.27
  - @backstage/plugin-permission-react@0.5.6

## 0.1.44-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2-next.1
  - @backstage/core-components@0.18.15-next.3
  - @backstage/ui@0.19.0-next.0
  - @backstage/core-compat-api@0.5.16-next.1

## 0.1.44-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.2-next.0
  - @backstage/core-components@0.18.15-next.0
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0
  - @backstage/plugin-permission-react@0.5.6-next.0
  - @backstage/core-compat-api@0.5.16-next.0
  - @backstage/plugin-devtools-common@0.1.27-next.0

## 0.1.43

### Patch Changes

- d421187: Reduced the initial app bundle size by loading page and optional UI implementations only when their extensions render.
- 38441ff: Migrate to toastApi from deprecated alertApi
- Updated dependencies
  - @backstage/core-components@0.18.14
  - @backstage/ui@0.18.0
  - @backstage/frontend-plugin-api@0.18.1
  - @backstage/core-compat-api@0.5.15
  - @backstage/core-plugin-api@1.12.10
  - @backstage/plugin-devtools-common@0.1.26
  - @backstage/plugin-permission-react@0.5.5

## 0.1.43-next.2

### Patch Changes

- 38441ff: Migrate to toastApi from deprecated alertApi
- Updated dependencies
  - @backstage/ui@0.18.0-next.2
  - @backstage/core-components@0.18.14-next.2
  - @backstage/core-plugin-api@1.12.10-next.1
  - @backstage/frontend-plugin-api@0.18.1-next.1
  - @backstage/plugin-permission-react@0.5.5-next.1
  - @backstage/plugin-devtools-common@0.1.26-next.0

## 0.1.43-next.1

### Patch Changes

- d421187: Reduced the initial app bundle size by loading page and optional UI implementations only when their extensions render.
- Updated dependencies
  - @backstage/core-components@0.18.14-next.1
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/ui@0.18.0-next.1
  - @backstage/core-compat-api@0.5.15-next.1
  - @backstage/core-plugin-api@1.12.10-next.0
  - @backstage/plugin-permission-react@0.5.5-next.0

## 0.1.43-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.2-next.0
  - @backstage/core-components@0.18.14-next.0
  - @backstage/core-compat-api@0.5.15-next.0

## 0.1.42

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13
  - @backstage/core-plugin-api@1.12.9
  - @backstage/ui@0.17.1
  - @backstage/frontend-plugin-api@0.18.0
  - @backstage/core-compat-api@0.5.14
  - @backstage/plugin-permission-react@0.5.4

## 0.1.42-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.0-next.0
  - @backstage/core-compat-api@0.5.14-next.1
  - @backstage/core-plugin-api@1.12.9-next.0
  - @backstage/core-components@0.18.13-next.2
  - @backstage/plugin-permission-react@0.5.4-next.0

## 0.1.42-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13-next.0
  - @backstage/ui@0.17.1-next.0
  - @backstage/core-compat-api@0.5.14-next.0

## 0.1.41

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/ui@0.17.0
  - @backstage/core-components@0.18.12
  - @backstage/core-compat-api@0.5.13
  - @backstage/core-plugin-api@1.12.8
  - @backstage/plugin-permission-react@0.5.3

## 0.1.41-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.0-next.0
  - @backstage/core-compat-api@0.5.13-next.0
  - @backstage/frontend-plugin-api@0.17.3-next.0
  - @backstage/core-components@0.18.12-next.0
  - @backstage/core-plugin-api@1.12.8-next.0
  - @backstage/plugin-permission-react@0.5.3-next.0

## 0.1.40

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.11
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/ui@0.16.0
  - @backstage/core-compat-api@0.5.12
  - @backstage/core-plugin-api@1.12.7
  - @backstage/plugin-permission-react@0.5.2

## 0.1.40-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/core-components@0.18.11-next.1
  - @backstage/ui@0.15.1-next.0
  - @backstage/core-compat-api@0.5.12-next.1
  - @backstage/core-plugin-api@1.12.7-next.0
  - @backstage/plugin-permission-react@0.5.2-next.0

## 0.1.40-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.11-next.0
  - @backstage/core-compat-api@0.5.12-next.0

## 0.1.39

### Patch Changes

- b15ef55: Scheduled Tasks page now refreshes its table automatically after a task is triggered or cancelled, so the updated status is visible without reloading the browser.
- 08c922e: Migrated `ConfigContent` component from Material UI to Backstage UI (BUI).
- 44d77e9: Removed separate nav item extensions. Sidebar entries are now provided via `title` and `icon` on each plugin's page extension.
- Updated dependencies
  - @backstage/core-components@0.18.10
  - @backstage/ui@0.15.0
  - @backstage/errors@1.3.1
  - @backstage/frontend-plugin-api@0.17.0
  - @backstage/core-plugin-api@1.12.6
  - @backstage/core-compat-api@0.5.11
  - @backstage/plugin-devtools-common@0.1.25
  - @backstage/plugin-permission-react@0.5.1

## 0.1.39-next.2

### Patch Changes

- 08c922e: Migrated `ConfigContent` component from Material UI to Backstage UI (BUI).
- Updated dependencies
  - @backstage/ui@0.15.0-next.2
  - @backstage/core-components@0.18.10-next.1

## 0.1.39-next.1

### Patch Changes

- b15ef55: Scheduled Tasks page now refreshes its table automatically after a task is triggered or cancelled, so the updated status is visible without reloading the browser.
- Updated dependencies
  - @backstage/ui@0.15.0-next.1
  - @backstage/frontend-plugin-api@0.17.0-next.1
  - @backstage/core-plugin-api@1.12.6-next.1

## 0.1.39-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.10-next.0
  - @backstage/ui@0.15.0-next.0
  - @backstage/errors@1.3.1-next.0
  - @backstage/core-compat-api@0.5.11-next.0
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/core-plugin-api@1.12.6-next.0
  - @backstage/plugin-devtools-common@0.1.25-next.0
  - @backstage/plugin-permission-react@0.5.1-next.0

## 0.1.38

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0
  - @backstage/errors@1.3.0
  - @backstage/frontend-plugin-api@0.16.0
  - @backstage/core-components@0.18.9
  - @backstage/core-compat-api@0.5.10
  - @backstage/plugin-permission-react@0.5.0
  - @backstage/core-plugin-api@1.12.5
  - @backstage/plugin-devtools-common@0.1.24

## 0.1.38-next.2

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.2
  - @backstage/errors@1.3.0-next.0
  - @backstage/core-components@0.18.9-next.1
  - @backstage/core-compat-api@0.5.10-next.2
  - @backstage/core-plugin-api@1.12.5-next.2
  - @backstage/frontend-plugin-api@0.16.0-next.2
  - @backstage/plugin-permission-react@0.4.42-next.1
  - @backstage/plugin-devtools-common@0.1.24-next.0

## 0.1.38-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.1
  - @backstage/frontend-plugin-api@0.16.0-next.1
  - @backstage/core-compat-api@0.5.10-next.1
  - @backstage/core-components@0.18.9-next.0
  - @backstage/core-plugin-api@1.12.5-next.1

## 0.1.38-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.0
  - @backstage/core-components@0.18.9-next.0
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/core-compat-api@0.5.10-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.23
  - @backstage/plugin-permission-react@0.4.42-next.0

## 0.1.37

### Patch Changes

- afabb37: Fixed URL encoding of task IDs for the trigger feature (tasks that contained a "/" in their ID were not triggered)
- f80195e: Added `cancelScheduledTask` to the DevTools API and a cancel button to the scheduled tasks UI.
- 538c985: Updated installation documentation to use feature discovery as the default.
- aa29b50: New frontend system pages now use the default plugin header together with `HeaderPage` instead of the legacy core page header pattern.
- 3f36ce1: Updated alpha plugin icons to follow the new frontend icon sizing rules when rendered in plugin and navigation surfaces.
- f4a1edd: Removed the deprecated `DevToolsContentBlueprint` from `@backstage/plugin-devtools-react`. DevTools pages in the new frontend system now use `SubPageBlueprint` tabs instead, and the catalog unprocessed entities alpha extension now attaches to DevTools as a subpage.
- Updated dependencies
  - @backstage/ui@0.13.0
  - @backstage/core-compat-api@0.5.9
  - @backstage/core-plugin-api@1.12.4
  - @backstage/core-components@0.18.8
  - @backstage/frontend-plugin-api@0.15.0
  - @backstage/plugin-devtools-common@0.1.23
  - @backstage/plugin-permission-react@0.4.41

## 0.1.37-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.5.9-next.2
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.1
  - @backstage/core-components@0.18.8-next.1
  - @backstage/plugin-devtools-react@0.1.2-next.1

## 0.1.37-next.1

### Patch Changes

- afabb37: Fixed URL encoding of task IDs for the trigger feature (tasks that contained a "/" in their ID were not triggered)
- Updated dependencies
  - @backstage/core-compat-api@0.5.9-next.1
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/plugin-devtools-common@0.1.22
  - @backstage/plugin-devtools-react@0.1.2-next.0
  - @backstage/plugin-permission-react@0.4.41-next.0

## 0.1.37-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/core-compat-api@0.5.9-next.0
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.22
  - @backstage/plugin-devtools-react@0.1.2-next.0
  - @backstage/plugin-permission-react@0.4.41-next.0

## 0.1.36

### Patch Changes

- 018ca87: Added `title` and `icon` to the plugin definition for the new frontend system.
- f2612c2: Fixes an issue where a user lacking permission to schedule tasks can now easily see the issue through a custom icon + tooltip.
- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- Updated dependencies
  - @backstage/core-components@0.18.7
  - @backstage/core-compat-api@0.5.8
  - @backstage/frontend-plugin-api@0.14.0
  - @backstage/plugin-devtools-react@0.1.1
  - @backstage/core-plugin-api@1.12.3
  - @backstage/plugin-permission-react@0.4.40
  - @backstage/plugin-devtools-common@0.1.22

## 0.1.36-next.1

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/plugin-devtools-react@0.1.1-next.1
  - @backstage/frontend-plugin-api@0.14.0-next.2
  - @backstage/core-compat-api@0.5.8-next.2
  - @backstage/core-components@0.18.7-next.2
  - @backstage/core-plugin-api@1.12.3-next.1
  - @backstage/plugin-permission-react@0.4.40-next.1

## 0.1.36-next.0

### Patch Changes

- f2612c2: Fixes an issue where a user lacking permission to schedule tasks can now easily see the issue through a custom icon + tooltip.
- Updated dependencies
  - @backstage/core-components@0.18.6-next.0
  - @backstage/core-compat-api@0.5.7-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.22-next.0
  - @backstage/plugin-devtools-react@0.1.1-next.0
  - @backstage/plugin-permission-react@0.4.40-next.0

## 0.1.35

### Patch Changes

- be6cef5: Add support for adding `unprocessed-entities` and other tabs to `devtools` when using the New Frontend system
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.3
  - @backstage/core-components@0.18.5
  - @backstage/plugin-devtools-react@0.1.0
  - @backstage/plugin-devtools-common@0.1.21
  - @backstage/core-compat-api@0.5.6

## 0.1.35-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5-next.0

## 0.1.35-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.5.6-next.0
  - @backstage/frontend-plugin-api@0.13.2

## 0.1.34

### Patch Changes

- d02db50: Remove unnecessary use of `compatWrapper` and `convertLegacyRouteRef`(s) for the new frontend system.
- 291bf9d: Added scheduled tasks UI feature for the DevTools plugin
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/core-components@0.18.4
  - @backstage/core-plugin-api@1.12.1
  - @backstage/plugin-devtools-common@0.1.20
  - @backstage/core-compat-api@0.5.5
  - @backstage/plugin-permission-react@0.4.39

## 0.1.34-next.0

### Patch Changes

- d02db50: Remove unnecessary use of `compatWrapper` and `convertLegacyRouteRef`(s) for the new frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2-next.0
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/core-components@0.18.4-next.0
  - @backstage/plugin-permission-react@0.4.39-next.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.19

## 0.1.33

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.0
  - @backstage/core-compat-api@0.5.4
  - @backstage/core-components@0.18.3
  - @backstage/core-plugin-api@1.12.0
  - @backstage/plugin-devtools-common@0.1.19
  - @backstage/plugin-permission-react@0.4.38

## 0.1.33-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-permission-react@0.4.38-next.0
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/core-components@0.18.3-next.0
  - @backstage/frontend-plugin-api@0.12.2-next.0
  - @backstage/core-compat-api@0.5.4-next.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.19-next.0

## 0.1.32

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2
  - @backstage/frontend-plugin-api@0.12.1
  - @backstage/core-compat-api@0.5.3
  - @backstage/core-plugin-api@1.11.1
  - @backstage/plugin-devtools-common@0.1.18
  - @backstage/plugin-permission-react@0.4.37

## 0.1.32-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.1
  - @backstage/core-plugin-api@1.11.1-next.0
  - @backstage/plugin-permission-react@0.4.37-next.0
  - @backstage/core-compat-api@0.5.3-next.1
  - @backstage/frontend-plugin-api@0.12.1-next.1
  - @backstage/plugin-devtools-common@0.1.18-next.0

## 0.1.32-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.0
  - @backstage/core-compat-api@0.5.3-next.0
  - @backstage/frontend-plugin-api@0.12.1-next.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.17
  - @backstage/plugin-permission-react@0.4.36

## 0.1.31

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.12.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/core-components@0.18.0
  - @backstage/core-compat-api@0.5.2

## 0.1.31-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.1-next.0
  - @backstage/core-components@0.17.6-next.0
  - @backstage/core-compat-api@0.5.2-next.1

## 0.1.31-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.5.2-next.0
  - @backstage/core-components@0.17.5
  - @backstage/core-plugin-api@1.10.9
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.11.0
  - @backstage/plugin-devtools-common@0.1.17
  - @backstage/plugin-permission-react@0.4.36

## 0.1.30

### Patch Changes

- e4ddf22: Internal update to align with new blueprint parameter naming in the new frontend system.
- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- Updated dependencies
  - @backstage/core-components@0.17.5
  - @backstage/frontend-plugin-api@0.11.0
  - @backstage/core-compat-api@0.5.0

## 0.1.30-next.2

### Patch Changes

- e4ddf22: Internal update to align with new blueprint parameter naming in the new frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.1
  - @backstage/core-compat-api@0.5.0-next.2
  - @backstage/core-components@0.17.5-next.1
  - @backstage/core-plugin-api@1.10.9
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.17
  - @backstage/plugin-permission-react@0.4.36

## 0.1.30-next.1

### Patch Changes

- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- Updated dependencies
  - @backstage/core-compat-api@0.4.5-next.1
  - @backstage/frontend-plugin-api@0.11.0-next.0
  - @backstage/core-components@0.17.5-next.0
  - @backstage/core-plugin-api@1.10.9
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.17
  - @backstage/plugin-permission-react@0.4.36

## 0.1.30-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.4.5-next.0
  - @backstage/frontend-plugin-api@0.10.4

## 0.1.29

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.4
  - @backstage/core-plugin-api@1.10.9
  - @backstage/core-compat-api@0.4.4
  - @backstage/frontend-plugin-api@0.10.4
  - @backstage/plugin-devtools-common@0.1.17
  - @backstage/plugin-permission-react@0.4.36

## 0.1.29-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.4-next.1
  - @backstage/core-plugin-api@1.10.9-next.0
  - @backstage/plugin-permission-react@0.4.36-next.0
  - @backstage/plugin-devtools-common@0.1.17-next.0
  - @backstage/core-compat-api@0.4.4-next.1
  - @backstage/frontend-plugin-api@0.10.4-next.1

## 0.1.29-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.4-next.0
  - @backstage/core-compat-api@0.4.4-next.0
  - @backstage/core-plugin-api@1.10.8
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.10.4-next.0
  - @backstage/plugin-devtools-common@0.1.16
  - @backstage/plugin-permission-react@0.4.35

## 0.1.28

### Patch Changes

- 18c64e9: Added the `info.packageJson` option to the plugin instance for the new frontend system.
- Updated dependencies
  - @backstage/core-components@0.17.3
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.3
  - @backstage/core-compat-api@0.4.3
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.16
  - @backstage/plugin-permission-react@0.4.35

## 0.1.28-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.3-next.0
  - @backstage/frontend-plugin-api@0.10.3-next.1
  - @backstage/core-compat-api@0.4.3-next.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.16
  - @backstage/plugin-permission-react@0.4.34

## 0.1.28-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.4.3-next.1
  - @backstage/core-components@0.17.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/plugin-devtools-common@0.1.16
  - @backstage/plugin-permission-react@0.4.34

## 0.1.28-next.0

### Patch Changes

- 18c64e9: Added the `info.packageJson` option to the plugin instance for the new frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/core-compat-api@0.4.3-next.0

## 0.1.27

### Patch Changes

- fb58f20: Internal update to use the new `pluginId` option of `createFrontendPlugin`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.2
  - @backstage/core-components@0.17.2
  - @backstage/core-compat-api@0.4.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/plugin-permission-react@0.4.34
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.16

## 0.1.27-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.4.2-next.3
  - @backstage/core-components@0.17.2-next.1
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/plugin-devtools-common@0.1.16-next.0
  - @backstage/plugin-permission-react@0.4.34-next.1

## 0.1.27-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/core-compat-api@0.4.2-next.2
  - @backstage/core-components@0.17.2-next.1
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/plugin-permission-react@0.4.34-next.1
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.16-next.0

## 0.1.27-next.1

### Patch Changes

- fb58f20: Internal update to use the new `pluginId` option of `createFrontendPlugin`.
- Updated dependencies
  - @backstage/core-components@0.17.2-next.0
  - @backstage/frontend-plugin-api@0.10.2-next.0
  - @backstage/core-compat-api@0.4.2-next.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.16-next.0
  - @backstage/plugin-permission-react@0.4.34-next.0

## 0.1.27-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.4.2-next.0
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.33

## 0.1.26

### Patch Changes

- e655f62: Updated `README.md` to use `yarn start` instead of `yarn dev`.
- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/core-compat-api@0.4.1
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/plugin-permission-react@0.4.33
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15

## 0.1.26-next.2

### Patch Changes

- e655f62: Updated `README.md` to use `yarn start` instead of `yarn dev`.
- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1-next.1
  - @backstage/core-compat-api@0.4.1-next.2
  - @backstage/core-components@0.17.1-next.1
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/plugin-permission-react@0.4.33-next.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15

## 0.1.26-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.1-next.0
  - @backstage/frontend-plugin-api@0.10.1-next.0
  - @backstage/core-compat-api@0.4.1-next.1
  - @backstage/core-plugin-api@1.10.5
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.32

## 0.1.26-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.4.1-next.0
  - @backstage/core-components@0.17.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.32

## 0.1.25

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/core-compat-api@0.4.0
  - @backstage/plugin-permission-react@0.4.32
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15

## 0.1.25-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.0-next.2
  - @backstage/core-compat-api@0.4.0-next.2
  - @backstage/core-components@0.16.5-next.1
  - @backstage/core-plugin-api@1.10.4
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.31

## 0.1.25-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.5-next.0
  - @backstage/core-compat-api@0.3.7-next.1
  - @backstage/core-plugin-api@1.10.4
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.9.6-next.1
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.31

## 0.1.25-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.6-next.0
  - @backstage/core-compat-api@0.3.7-next.0

## 0.1.24

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4
  - @backstage/frontend-plugin-api@0.9.5
  - @backstage/core-compat-api@0.3.6
  - @backstage/core-plugin-api@1.10.4
  - @backstage/plugin-permission-react@0.4.31
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15

## 0.1.24-next.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.3
  - @backstage/core-compat-api@0.3.6-next.3
  - @backstage/core-components@0.16.4-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.31-next.0

## 0.1.24-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.4-next.1
  - @backstage/core-compat-api@0.3.6-next.2
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/errors@1.2.7
  - @backstage/frontend-plugin-api@0.9.5-next.2
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.31-next.0

## 0.1.24-next.1

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4-next.0
  - @backstage/frontend-plugin-api@0.9.5-next.1
  - @backstage/core-compat-api@0.3.6-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/plugin-permission-react@0.4.31-next.0
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15

## 0.1.24-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.0
  - @backstage/core-compat-api@0.3.6-next.0
  - @backstage/core-components@0.16.3
  - @backstage/core-plugin-api@1.10.3
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.30

## 0.1.23

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4
  - @backstage/core-plugin-api@1.10.3
  - @backstage/core-components@0.16.3
  - @backstage/core-compat-api@0.3.5
  - @backstage/errors@1.2.7
  - @backstage/plugin-devtools-common@0.1.15
  - @backstage/plugin-permission-react@0.4.30

## 0.1.23-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4-next.0
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/core-compat-api@0.3.5-next.0
  - @backstage/core-components@0.16.3-next.0
  - @backstage/plugin-permission-react@0.4.30-next.0
  - @backstage/errors@1.2.7-next.0
  - @backstage/plugin-devtools-common@0.1.15-next.0

## 0.1.22

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.3.4
  - @backstage/frontend-plugin-api@0.9.3
  - @backstage/core-components@0.16.2
  - @backstage/errors@1.2.6
  - @backstage/core-plugin-api@1.10.2
  - @backstage/plugin-devtools-common@0.1.14
  - @backstage/plugin-permission-react@0.4.29

## 0.1.22-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.3.4-next.2
  - @backstage/errors@1.2.6-next.0
  - @backstage/core-components@0.16.2-next.2
  - @backstage/core-plugin-api@1.10.2-next.0
  - @backstage/frontend-plugin-api@0.9.3-next.2
  - @backstage/plugin-devtools-common@0.1.14-next.0
  - @backstage/plugin-permission-react@0.4.29-next.0

## 0.1.22-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.2-next.1
  - @backstage/core-compat-api@0.3.4-next.1
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5
  - @backstage/frontend-plugin-api@0.9.3-next.1
  - @backstage/plugin-devtools-common@0.1.13
  - @backstage/plugin-permission-react@0.4.28

## 0.1.22-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.3-next.0
  - @backstage/core-compat-api@0.3.4-next.0
  - @backstage/core-components@0.16.2-next.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5
  - @backstage/plugin-devtools-common@0.1.13
  - @backstage/plugin-permission-react@0.4.28

## 0.1.20

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0
  - @backstage/core-compat-api@0.3.2
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5
  - @backstage/frontend-plugin-api@0.9.1
  - @backstage/plugin-devtools-common@0.1.13
  - @backstage/plugin-permission-react@0.4.28

## 0.1.20-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.2
  - @backstage/core-compat-api@0.3.2-next.2
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.9.1-next.2
  - @backstage/plugin-devtools-common@0.1.12
  - @backstage/plugin-permission-react@0.4.27

## 0.1.20-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.3.2-next.1
  - @backstage/core-components@0.16.0-next.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.9.1-next.1
  - @backstage/plugin-devtools-common@0.1.12
  - @backstage/plugin-permission-react@0.4.27

## 0.1.20-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.0
  - @backstage/core-compat-api@0.3.2-next.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.9.1-next.0
  - @backstage/plugin-devtools-common@0.1.12
  - @backstage/plugin-permission-react@0.4.27

## 0.1.19

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/core-components@0.15.1
  - @backstage/frontend-plugin-api@0.9.0
  - @backstage/core-compat-api@0.3.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-permission-react@0.4.27
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12

## 0.1.19-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.3.1-next.2
  - @backstage/core-components@0.15.1-next.2
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.9.0-next.2
  - @backstage/plugin-devtools-common@0.1.12
  - @backstage/plugin-permission-react@0.4.27-next.1

## 0.1.19-next.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/core-components@0.15.1-next.1
  - @backstage/frontend-plugin-api@0.9.0-next.1
  - @backstage/core-compat-api@0.3.1-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/plugin-permission-react@0.4.27-next.1
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12

## 0.1.19-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0-next.0
  - @backstage/core-compat-api@0.3.1-next.0
  - @backstage/core-components@0.15.1-next.0
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12
  - @backstage/plugin-permission-react@0.4.27-next.0

## 0.1.18

### Patch Changes

- fec8b57: Updated exports to use the new type parameters for extensions and extension blueprints.
- 019d9ad: Minor dockerfile syntax update
- Updated dependencies
  - @backstage/core-components@0.15.0
  - @backstage/frontend-plugin-api@0.8.0
  - @backstage/core-compat-api@0.3.0
  - @backstage/core-plugin-api@1.9.4
  - @backstage/plugin-permission-react@0.4.26
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12

## 0.1.18-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.11-next.1
  - @backstage/core-compat-api@0.3.0-next.2
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/frontend-plugin-api@0.8.0-next.2
  - @backstage/plugin-permission-react@0.4.26-next.0
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12

## 0.1.18-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.1
  - @backstage/core-compat-api@0.3.0-next.1
  - @backstage/core-components@0.14.11-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12
  - @backstage/plugin-permission-react@0.4.25

## 0.1.18-next.0

### Patch Changes

- fec8b57: Updated exports to use the new type parameters for extensions and extension blueprints.
- 019d9ad: Minor dockerfile syntax update
- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.0
  - @backstage/core-compat-api@0.2.9-next.0
  - @backstage/core-components@0.14.10
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12
  - @backstage/plugin-permission-react@0.4.25

## 0.1.17

### Patch Changes

- c7603e8: Deprecate the old pattern of `create*Extension`, and replace it with the equivalent Blueprint implementation instead
- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0
  - @backstage/core-components@0.14.10
  - @backstage/core-compat-api@0.2.8
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12
  - @backstage/plugin-permission-react@0.4.25

## 0.1.17-next.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0-next.3
  - @backstage/core-compat-api@0.2.8-next.3
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.12-next.1
  - @backstage/plugin-permission-react@0.4.25-next.1

## 0.1.17-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0-next.2
  - @backstage/core-compat-api@0.2.8-next.2
  - @backstage/plugin-devtools-common@0.1.12-next.1
  - @backstage/plugin-permission-react@0.4.25-next.1
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.17-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.8-next.1
  - @backstage/core-compat-api@0.2.8-next.1
  - @backstage/plugin-devtools-common@0.1.12-next.0
  - @backstage/plugin-permission-react@0.4.25-next.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.8-next.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-compat-api@0.2.8-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.11
  - @backstage/plugin-permission-react@0.4.24

## 0.1.16

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9
  - @backstage/plugin-permission-react@0.4.24
  - @backstage/plugin-devtools-common@0.1.11
  - @backstage/frontend-plugin-api@0.6.7
  - @backstage/core-compat-api@0.2.7
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.16-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.1
  - @backstage/frontend-plugin-api@0.6.7-next.1
  - @backstage/core-compat-api@0.2.7-next.1

## 0.1.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.0
  - @backstage/frontend-plugin-api@0.6.7-next.0
  - @backstage/core-compat-api@0.2.7-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.10
  - @backstage/plugin-permission-react@0.4.23

## 0.1.15

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8
  - @backstage/core-compat-api@0.2.6
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-permission-react@0.4.23
  - @backstage/plugin-devtools-common@0.1.10
  - @backstage/frontend-plugin-api@0.6.6
  - @backstage/errors@1.2.4

## 0.1.15-next.2

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8-next.2
  - @backstage/plugin-permission-react@0.4.23-next.1
  - @backstage/plugin-devtools-common@0.1.10-next.0
  - @backstage/frontend-plugin-api@0.6.6-next.2
  - @backstage/core-compat-api@0.2.6-next.2
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/errors@1.2.4

## 0.1.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.1
  - @backstage/core-compat-api@0.2.6-next.1
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/frontend-plugin-api@0.6.6-next.1
  - @backstage/plugin-permission-react@0.4.23-next.0
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.9

## 0.1.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.0
  - @backstage/core-compat-api@0.2.6-next.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.6.6-next.0
  - @backstage/plugin-devtools-common@0.1.9
  - @backstage/plugin-permission-react@0.4.22

## 0.1.14

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.2.5
  - @backstage/core-components@0.14.7
  - @backstage/frontend-plugin-api@0.6.5

## 0.1.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.6-next.1
  - @backstage/frontend-plugin-api@0.6.5-next.1
  - @backstage/core-compat-api@0.2.5-next.1

## 0.1.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.2.5-next.0
  - @backstage/core-components@0.14.5-next.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.6.5-next.0
  - @backstage/plugin-devtools-common@0.1.9
  - @backstage/plugin-permission-react@0.4.22

## 0.1.13

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.2.4
  - @backstage/core-components@0.14.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.4
  - @backstage/plugin-permission-react@0.4.22
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.9

## 0.1.13-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.4-next.1
  - @backstage/core-compat-api@0.2.4-next.1
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.9
  - @backstage/plugin-permission-react@0.4.21

## 0.1.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-compat-api@0.2.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.6.4-next.0
  - @backstage/plugin-devtools-common@0.1.9
  - @backstage/plugin-permission-react@0.4.21

## 0.1.12

### Patch Changes

- e8f026a: Use ESM exports of react-use library
- Updated dependencies
  - @backstage/core-components@0.14.3
  - @backstage/frontend-plugin-api@0.6.3
  - @backstage/core-compat-api@0.2.3
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.9
  - @backstage/plugin-permission-react@0.4.21

## 0.1.11

### Patch Changes

- e8f026a: Use ESM exports of react-use library
- Updated dependencies
  - @backstage/core-components@0.14.2
  - @backstage/frontend-plugin-api@0.6.2
  - @backstage/core-compat-api@0.2.2
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/plugin-devtools-common@0.1.9
  - @backstage/plugin-permission-react@0.4.21

## 0.1.10

### Patch Changes

- a0e3393: Updated to use `fetchApi` as per [ADR013](https://backstage.io/docs/architecture-decisions/adrs-adr013)
- 8b0026d: Removed unused `devDependencies` identified in Knip Report
- Updated dependencies
  - @backstage/core-components@0.14.1
  - @backstage/errors@1.2.4
  - @backstage/core-compat-api@0.2.1
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.1
  - @backstage/plugin-devtools-common@0.1.9
  - @backstage/plugin-permission-react@0.4.21

## 0.1.10-next.2

### Patch Changes

- 8b0026d: Removed unused `devDependencies` identified in Knip Report
- Updated dependencies
  - @backstage/core-components@0.14.1-next.2
  - @backstage/frontend-plugin-api@0.6.1-next.2
  - @backstage/core-compat-api@0.2.1-next.2
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/errors@1.2.4-next.0
  - @backstage/plugin-devtools-common@0.1.9-next.1
  - @backstage/plugin-permission-react@0.4.21-next.1

## 0.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/plugin-permission-react@0.4.21-next.1
  - @backstage/frontend-plugin-api@0.6.1-next.1
  - @backstage/core-compat-api@0.2.1-next.1
  - @backstage/errors@1.2.4-next.0
  - @backstage/plugin-devtools-common@0.1.9-next.1

## 0.1.10-next.0

### Patch Changes

- a0e3393: Updated to use `fetchApi` as per [ADR013](https://backstage.io/docs/architecture-decisions/adrs-adr013)
- Updated dependencies
  - @backstage/errors@1.2.4-next.0
  - @backstage/core-components@0.14.1-next.0
  - @backstage/core-plugin-api@1.9.1-next.0
  - @backstage/frontend-plugin-api@0.6.1-next.0
  - @backstage/core-compat-api@0.2.1-next.0
  - @backstage/plugin-devtools-common@0.1.9-next.0
  - @backstage/plugin-permission-react@0.4.21-next.0

## 0.1.9

### Patch Changes

- c12a86c: Refactored code to improve accessibility by moving elements outside the `ul` tag and placing them appropriately. Also adjusted theme to offer better contrast.
- 9aac2b0: Use `--cwd` as the first `yarn` argument
- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- b89d8be: Added alpha support for the New Frontend System (Declarative Integration)
- 995d280: Updated imports from named to default imports to help with the Material UI v4 to v5 migration
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0
  - @backstage/core-compat-api@0.2.0
  - @backstage/core-components@0.14.0
  - @backstage/core-plugin-api@1.9.0
  - @backstage/plugin-permission-react@0.4.20
  - @backstage/errors@1.2.3
  - @backstage/plugin-devtools-common@0.1.8

## 0.1.9-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.0-next.2
  - @backstage/core-compat-api@0.2.0-next.3
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/errors@1.2.3
  - @backstage/frontend-plugin-api@0.6.0-next.3
  - @backstage/plugin-devtools-common@0.1.8
  - @backstage/plugin-permission-react@0.4.20-next.1

## 0.1.9-next.2

### Patch Changes

- 9aac2b0: Use `--cwd` as the first `yarn` argument
- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- Updated dependencies
  - @backstage/core-components@0.14.0-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.2
  - @backstage/plugin-permission-react@0.4.20-next.1
  - @backstage/core-compat-api@0.2.0-next.2
  - @backstage/errors@1.2.3
  - @backstage/plugin-devtools-common@0.1.8

## 0.1.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0-next.1
  - @backstage/core-compat-api@0.2.0-next.1
  - @backstage/core-components@0.14.0-next.0
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/errors@1.2.3
  - @backstage/plugin-devtools-common@0.1.8
  - @backstage/plugin-permission-react@0.4.20-next.0

## 0.1.9-next.0

### Patch Changes

- c12a86c: Refactored code to improve accessibility by moving elements outside the `ul` tag and placing them appropriately. Also adjusted theme to offer better contrast.
- b89d8be: Added alpha support for the New Frontend System (Declarative Integration)
- 995d280: Updated imports from named to default imports to help with the Material UI v4 to v5 migration
- Updated dependencies
  - @backstage/core-compat-api@0.1.2-next.0
  - @backstage/frontend-plugin-api@0.5.1-next.0
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/errors@1.2.3
  - @backstage/plugin-devtools-common@0.1.8
  - @backstage/plugin-permission-react@0.4.19

## 0.1.8

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/plugin-permission-react@0.4.19
  - @backstage/errors@1.2.3
  - @backstage/plugin-devtools-common@0.1.8

## 0.1.8-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/core-components@0.13.10-next.1
  - @backstage/plugin-permission-react@0.4.19-next.1
  - @backstage/errors@1.2.3
  - @backstage/plugin-devtools-common@0.1.7

## 0.1.8-next.0

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10-next.0
  - @backstage/plugin-permission-react@0.4.19-next.0
  - @backstage/core-plugin-api@1.8.1
  - @backstage/errors@1.2.3
  - @backstage/plugin-devtools-common@0.1.7

## 0.1.7

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/core-components@0.13.9
  - @backstage/theme@0.5.0
  - @backstage/plugin-permission-react@0.4.18
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.7

## 0.1.7-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.9-next.3
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0-next.1
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.6
  - @backstage/plugin-permission-react@0.4.18-next.1

## 0.1.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.5.0-next.1
  - @backstage/core-components@0.13.9-next.2
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.6
  - @backstage/plugin-permission-react@0.4.18-next.1

## 0.1.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.9-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/plugin-permission-react@0.4.18-next.1
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0-next.0
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.6

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/core-components@0.13.9-next.0
  - @backstage/theme@0.5.0-next.0
  - @backstage/plugin-permission-react@0.4.18-next.0
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.6

## 0.1.6

### Patch Changes

- 6c2b872153: Add official support for React 18.
- 4aa43f62aa: Updated dependency `cross-fetch` to `^4.0.0`.
- Updated dependencies
  - @backstage/core-components@0.13.8
  - @backstage/core-plugin-api@1.8.0
  - @backstage/plugin-permission-react@0.4.17
  - @backstage/theme@0.4.4
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.6

## 0.1.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.8-next.2

## 0.1.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.8-next.1
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/errors@1.2.3
  - @backstage/theme@0.4.4-next.0
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.5
  - @backstage/plugin-permission-react@0.4.17-next.0

## 0.1.6-next.0

### Patch Changes

- 6c2b872153: Add official support for React 18.
- Updated dependencies
  - @backstage/core-components@0.13.7-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/plugin-permission-react@0.4.17-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.5

## 0.1.5

### Patch Changes

- 9a1fce352e: Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.7.0
  - @backstage/core-components@0.13.6
  - @backstage/errors@1.2.3
  - @backstage/plugin-permission-react@0.4.16
  - @backstage/theme@0.4.3
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.5

## 0.1.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.6-next.2
  - @backstage/core-plugin-api@1.7.0-next.1
  - @backstage/errors@1.2.3-next.0
  - @backstage/theme@0.4.3-next.0
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.5-next.0
  - @backstage/plugin-permission-react@0.4.16-next.1

## 0.1.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.6-next.1
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/plugin-permission-react@0.4.16-next.0
  - @backstage/errors@1.2.2
  - @backstage/theme@0.4.2
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.4

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/core-components@0.13.6-next.0
  - @backstage/plugin-permission-react@0.4.16-next.0
  - @backstage/errors@1.2.2
  - @backstage/theme@0.4.2
  - @backstage/types@1.1.1
  - @backstage/plugin-devtools-common@0.1.4

## 0.1.4

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- 12e644aa4eef: Show resource utilization in `DevTools` plugin
- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/core-components@0.13.5
  - @backstage/core-plugin-api@1.6.0
  - @backstage/errors@1.2.2
  - @backstage/plugin-devtools-common@0.1.4
  - @backstage/plugin-permission-react@0.4.15
  - @backstage/theme@0.4.2
  - @backstage/types@1.1.1

## 0.1.4-next.3

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/core-components@0.13.5-next.3
  - @backstage/core-plugin-api@1.6.0-next.3
  - @backstage/errors@1.2.2-next.0
  - @backstage/plugin-devtools-common@0.1.4-next.2
  - @backstage/plugin-permission-react@0.4.15-next.3
  - @backstage/theme@0.4.2-next.0
  - @backstage/types@1.1.1-next.0

## 0.1.4-next.2

### Patch Changes

- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/core-components@0.13.5-next.2
  - @backstage/core-plugin-api@1.6.0-next.2
  - @backstage/plugin-permission-react@0.4.15-next.2
  - @backstage/errors@1.2.1
  - @backstage/theme@0.4.1
  - @backstage/types@1.1.0
  - @backstage/plugin-devtools-common@0.1.4-next.1

## 0.1.4-next.1

### Patch Changes

- 12e644aa4eef: Show resource utilization in `DevTools` plugin
- Updated dependencies
  - @backstage/core-components@0.13.5-next.1
  - @backstage/plugin-devtools-common@0.1.4-next.0
  - @backstage/core-plugin-api@1.6.0-next.1
  - @backstage/plugin-permission-react@0.4.15-next.1
  - @backstage/errors@1.2.1
  - @backstage/theme@0.4.1
  - @backstage/types@1.1.0

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.6.0-next.0
  - @backstage/core-components@0.13.5-next.0
  - @backstage/errors@1.2.1
  - @backstage/theme@0.4.1
  - @backstage/types@1.1.0
  - @backstage/plugin-devtools-common@0.1.3
  - @backstage/plugin-permission-react@0.4.15-next.0

## 0.1.3

### Patch Changes

- 48b6a04ad045: Fix readme typo
- Updated dependencies
  - @backstage/plugin-devtools-common@0.1.3
  - @backstage/core-components@0.13.4
  - @backstage/core-plugin-api@1.5.3
  - @backstage/errors@1.2.1
  - @backstage/theme@0.4.1
  - @backstage/types@1.1.0
  - @backstage/plugin-permission-react@0.4.14

## 0.1.3-next.1

### Patch Changes

- 48b6a04ad045: Fix readme typo
- Updated dependencies
  - @backstage/plugin-devtools-common@0.1.3-next.0
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/errors@1.2.1
  - @backstage/theme@0.4.1
  - @backstage/types@1.1.0
  - @backstage/plugin-permission-react@0.4.14

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/errors@1.2.1
  - @backstage/theme@0.4.1
  - @backstage/types@1.1.0
  - @backstage/plugin-devtools-common@0.1.2
  - @backstage/plugin-permission-react@0.4.14

## 0.1.2

### Patch Changes

- 5969639fd075: Allow specifying custom title for `DevToolsLayout`
- 2c4869473155: Updated the `README` with instructions on how to integrate the Catalog Unprocessed Entities plugin as a tab within DevTools
- e6f50426333b: update some peer dependencies to silence yarn install
- Updated dependencies
  - @backstage/theme@0.4.1
  - @backstage/errors@1.2.1
  - @backstage/core-components@0.13.3
  - @backstage/core-plugin-api@1.5.3
  - @backstage/types@1.1.0
  - @backstage/plugin-devtools-common@0.1.2
  - @backstage/plugin-permission-react@0.4.14

## 0.1.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1-next.1
  - @backstage/core-plugin-api@1.5.3-next.1
  - @backstage/core-components@0.13.3-next.2
  - @backstage/errors@1.2.1-next.0
  - @backstage/types@1.1.0
  - @backstage/plugin-devtools-common@0.1.2-next.0
  - @backstage/plugin-permission-react@0.4.14-next.2

## 0.1.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1-next.0
  - @backstage/core-components@0.13.3-next.1
  - @backstage/core-plugin-api@1.5.3-next.0
  - @backstage/plugin-permission-react@0.4.14-next.1

## 0.1.2-next.0

### Patch Changes

- 5969639fd075: Allow specifying custom title for `DevToolsLayout`
- 2c4869473155: Updated the `README` with instructions on how to integrate the Catalog Unprocessed Entities plugin as a tab within DevTools
- Updated dependencies
  - @backstage/errors@1.2.1-next.0
  - @backstage/core-components@0.13.3-next.0
  - @backstage/core-plugin-api@1.5.2
  - @backstage/theme@0.4.0
  - @backstage/types@1.1.0
  - @backstage/plugin-devtools-common@0.1.2-next.0
  - @backstage/plugin-permission-react@0.4.14-next.0

## 0.1.1

### Patch Changes

- 62d191f6c8b5: Updated DevTools documentation for Docker users
- bbe15f70c5cc: Added note to README about how secrets are displayed in the Config tab of the DevTools plugin
- Updated dependencies
  - @backstage/core-plugin-api@1.5.2
  - @backstage/core-components@0.13.2
  - @backstage/types@1.1.0
  - @backstage/theme@0.4.0
  - @backstage/errors@1.2.0
  - @backstage/plugin-devtools-common@0.1.1
  - @backstage/plugin-permission-react@0.4.13

## 0.1.1-next.3

### Patch Changes

- 62d191f6c8b5: Updated DevTools documentation for Docker users
- Updated dependencies
  - @backstage/core-components@0.13.2-next.3
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/errors@1.2.0-next.0
  - @backstage/theme@0.4.0-next.1
  - @backstage/types@1.0.2
  - @backstage/plugin-devtools-common@0.1.1-next.0
  - @backstage/plugin-permission-react@0.4.13-next.0

## 0.1.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.0-next.1
  - @backstage/core-components@0.13.2-next.2
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/plugin-permission-react@0.4.13-next.0

## 0.1.1-next.1

### Patch Changes

- bbe15f70c5cc: Added note to README about how secrets are displayed in the Config tab of the DevTools plugin
- Updated dependencies
  - @backstage/errors@1.2.0-next.0
  - @backstage/plugin-devtools-common@0.1.1-next.0
  - @backstage/core-components@0.13.2-next.1
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/theme@0.4.0-next.0
  - @backstage/types@1.0.2
  - @backstage/plugin-permission-react@0.4.13-next.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.0-next.0
  - @backstage/core-components@0.13.2-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/plugin-permission-react@0.4.12
  - @backstage/errors@1.1.5
  - @backstage/types@1.0.2
  - @backstage/plugin-devtools-common@0.1.0

## 0.1.0

### Minor Changes

- 347aeca204c: Introduced the DevTools plugin, checkout the plugin's [`README.md`](https://github.com/backstage/backstage/tree/master/plugins/devtools) for more details!

### Patch Changes

- Updated dependencies
  - @backstage/plugin-devtools-common@0.1.0
  - @backstage/theme@0.3.0
  - @backstage/core-components@0.13.1
  - @backstage/core-plugin-api@1.5.1
  - @backstage/errors@1.1.5
  - @backstage/types@1.0.2
  - @backstage/plugin-permission-react@0.4.12

## 0.1.0-next.0

### Minor Changes

- 347aeca204c: Introduced the DevTools plugin, checkout the plugin's [`README.md`](https://github.com/backstage/backstage/tree/master/plugins/devtools) for more details!

### Patch Changes

- Updated dependencies
  - @backstage/plugin-devtools-common@0.1.0-next.0
  - @backstage/theme@0.3.0-next.0
  - @backstage/core-components@0.13.1-next.1
  - @backstage/core-plugin-api@1.5.1
  - @backstage/plugin-permission-react@0.4.12
