# @backstage/plugin-mui-to-bui

## 0.2.15-next.2

### Patch Changes

- 89d9832: Added the Emotion packages that Material UI needs as dependencies. They were missing when dependencies aren't hoisted.
- 4c3b813: The theme converter no longer outputs `undefined` for colors that are missing from the MUI theme.
- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/ui@0.20.2-next.2
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/theme@0.7.6-next.0

## 0.2.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.20.2-next.1
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/core-plugin-api@1.13.2-next.0

## 0.2.15-next.0

### Patch Changes

- 078968f: Declared the types of exported components explicitly, so that their published type declarations stay the same across TypeScript versions, including TypeScript 7. This has no effect on how the components are used.
- Updated dependencies
  - @backstage/ui@0.20.2-next.0

## 0.2.14

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.20.1
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/theme@0.7.5
  - @backstage/core-plugin-api@1.13.1

## 0.2.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.7.5-next.0

## 0.2.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/ui@0.20.1-next.0
  - @backstage/core-plugin-api@1.13.1-next.0

## 0.2.13

### Patch Changes

- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/core-plugin-api@1.13.0
  - @backstage/ui@0.20.0
  - @backstage/theme@0.7.4

## 0.2.13-next.2

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.20.0-next.0
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/core-plugin-api@1.12.12-next.2

## 0.2.13-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.12-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.1

## 0.2.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.0

## 0.2.12

### Patch Changes

- 701eaf4: The text now points to the main documentation instead of repeating information here.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/ui@0.19.0
  - @backstage/core-plugin-api@1.12.11

## 0.2.12-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2-next.1
  - @backstage/ui@0.19.0-next.0

## 0.2.12-next.1

### Patch Changes

- 701eaf4: The text now points to the main documentation instead of repeating information here.

## 0.2.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0

## 0.2.11

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.18.0
  - @backstage/frontend-plugin-api@0.18.1
  - @backstage/core-plugin-api@1.12.10

## 0.2.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/ui@0.18.0-next.1
  - @backstage/core-plugin-api@1.12.10-next.0

## 0.2.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.2-next.0

## 0.2.10

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.9
  - @backstage/ui@0.17.1
  - @backstage/frontend-plugin-api@0.18.0

## 0.2.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.0-next.0
  - @backstage/core-plugin-api@1.12.9-next.0

## 0.2.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.1-next.0

## 0.2.9

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/ui@0.17.0
  - @backstage/core-plugin-api@1.12.8

## 0.2.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.0-next.0
  - @backstage/frontend-plugin-api@0.17.3-next.0
  - @backstage/core-plugin-api@1.12.8-next.0

## 0.2.8

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/ui@0.16.0
  - @backstage/core-plugin-api@1.12.7

## 0.2.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/ui@0.15.1-next.0
  - @backstage/core-plugin-api@1.12.7-next.0

## 0.2.7

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.15.0
  - @backstage/frontend-plugin-api@0.17.0
  - @backstage/core-plugin-api@1.12.6

## 0.2.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.15.0-next.0
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/core-plugin-api@1.12.6-next.0
  - @backstage/theme@0.7.3

## 0.2.6

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0
  - @backstage/theme@0.7.3
  - @backstage/frontend-plugin-api@0.16.0
  - @backstage/core-plugin-api@1.12.5

## 0.2.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.2
  - @backstage/theme@0.7.3-next.0
  - @backstage/core-plugin-api@1.12.5-next.2
  - @backstage/frontend-plugin-api@0.16.0-next.2

## 0.2.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.1
  - @backstage/frontend-plugin-api@0.16.0-next.1
  - @backstage/core-plugin-api@1.12.5-next.1

## 0.2.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.0
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/theme@0.7.2

## 0.2.5

### Patch Changes

- 538c985: Updated installation documentation to use feature discovery as the default.
- ad7c883: Updated the MUI to BUI theme converter page to use the renamed `Header` component from `@backstage/ui`.
- Updated dependencies
  - @backstage/ui@0.13.0
  - @backstage/core-plugin-api@1.12.4
  - @backstage/frontend-plugin-api@0.15.0

## 0.2.5-next.2

### Patch Changes

- ad7c883: Updated the MUI to BUI theme converter page to use the renamed `Header` component from `@backstage/ui`.
- Updated dependencies
  - @backstage/ui@0.13.0-next.2
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.1

## 0.2.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.13.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/theme@0.7.2

## 0.2.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.12.1-next.0
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/theme@0.7.2

## 0.2.4

### Patch Changes

- 4137a43: Updated CSS token references to use renamed `--bui-bg-app` and `--bui-border-2` tokens.
- a88c437: Updated MUI to BUI theme converter to align with latest token changes

  **Changes:**

  - Removed generation of deprecated tokens: `--bui-fg-link`, `--bui-fg-link-hover`, `--bui-fg-tint`, `--bui-fg-tint-disabled`, `--bui-bg-tint` and all its variants
  - Added generation of new `info` status tokens: `--bui-fg-info`, `--bui-fg-info-on-bg`, `--bui-bg-info`, `--bui-border-info`
  - Updated status color mapping to generate both standalone and `-on-bg` variants for danger, warning, success, and info
  - Status colors now use `.main` for standalone variants and `.dark` for `-on-bg` variants, providing better visual hierarchy

  The converter now generates tokens that match the updated BUI design system structure, with clear distinction between status colors for standalone use vs. use on colored backgrounds.

- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- Updated dependencies
  - @backstage/ui@0.12.0
  - @backstage/theme@0.7.2
  - @backstage/frontend-plugin-api@0.14.0
  - @backstage/core-plugin-api@1.12.3

## 0.2.4-next.2

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/ui@0.12.0-next.2
  - @backstage/frontend-plugin-api@0.14.0-next.2
  - @backstage/core-plugin-api@1.12.3-next.1
  - @backstage/theme@0.7.2-next.1

## 0.2.4-next.1

### Patch Changes

- a88c437: Updated MUI to BUI theme converter to align with latest token changes

  **Changes:**

  - Removed generation of deprecated tokens: `--bui-fg-link`, `--bui-fg-link-hover`, `--bui-fg-tint`, `--bui-fg-tint-disabled`, `--bui-bg-tint` and all its variants
  - Added generation of new `info` status tokens: `--bui-fg-info`, `--bui-fg-info-on-bg`, `--bui-bg-info`, `--bui-border-info`
  - Updated status color mapping to generate both standalone and `-on-bg` variants for danger, warning, success, and info
  - Status colors now use `.main` for standalone variants and `.dark` for `-on-bg` variants, providing better visual hierarchy

  The converter now generates tokens that match the updated BUI design system structure, with clear distinction between status colors for standalone use vs. use on colored backgrounds.

- Updated dependencies
  - @backstage/ui@0.12.0-next.1
  - @backstage/theme@0.7.2-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.1

## 0.2.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.12.0-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/theme@0.7.1

## 0.2.3

### Patch Changes

- f157f43: Fix installation command
- e4a1180: Updated tokens from `--bui-bg` to `--bui-bg-surface-0`
- Updated dependencies
  - @backstage/ui@0.11.0
  - @backstage/frontend-plugin-api@0.13.3

## 0.2.3-next.0

### Patch Changes

- e4a1180: Updated tokens from `--bui-bg` to `--bui-bg-surface-0`
- Updated dependencies
  - @backstage/ui@0.11.0-next.0
  - @backstage/core-plugin-api@1.12.1
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/theme@0.7.1

## 0.2.2

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.10.0
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/core-plugin-api@1.12.1
  - @backstage/theme@0.7.1

## 0.2.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.10.0-next.1

## 0.2.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.9.1-next.0
  - @backstage/frontend-plugin-api@0.13.2-next.0
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/theme@0.7.1-next.0

## 0.2.1

### Patch Changes

- 5c614ff: Updated BUI checkbox preview example to align with new component API.
- Updated dependencies
  - @backstage/ui@0.9.0
  - @backstage/frontend-plugin-api@0.13.0
  - @backstage/core-compat-api@0.5.4
  - @backstage/core-plugin-api@1.12.0

## 0.2.1-next.1

### Patch Changes

- 5c614ff: Updated BUI checkbox preview example to align with new component API.
- Updated dependencies
  - @backstage/ui@0.9.0-next.1

## 0.2.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.8.2-next.0
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/frontend-plugin-api@0.12.2-next.0
  - @backstage/core-compat-api@0.5.4-next.0
  - @backstage/theme@0.7.0

## 0.2.0

### Minor Changes

- d5cbdba: This is the first release of the Material UI to Backstage UI migration helper plugin. It adds a new page at `/mui-to-bui` that converts an existing MUI v5 theme into Backstage UI (BUI) CSS variables, with live preview and copy/download.

### Patch Changes

- 28ee81c: Fix invalid conversion for `--bui-bg` variable
- Updated dependencies
  - @backstage/ui@0.8.0
  - @backstage/frontend-plugin-api@0.12.1
  - @backstage/theme@0.7.0
  - @backstage/core-compat-api@0.5.3
  - @backstage/core-plugin-api@1.11.1

## 0.2.0-next.0

### Minor Changes

- d5cbdba: This is the first release of the Material UI to Backstage UI migration helper plugin. It adds a new page at `/mui-to-bui` that converts an existing MUI v5 theme into Backstage UI (BUI) CSS variables, with live preview and copy/download.

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.7.2-next.1
  - @backstage/theme@0.6.9-next.0
