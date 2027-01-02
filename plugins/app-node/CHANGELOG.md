# @backstage/plugin-app-node

## 0.1.53-next.1

### Patch Changes

- bff1c7a: Added `resolveAppPackagePath`, which resolves a path in the app package that the backend serves. If the regular lookup with `resolvePackagePath` can't find the app package, it's resolved from the backend package, which depends on it. This finds the app package when the package manager doesn't hoist it, or installs dependencies outside of the project, as with the global virtual store of pnpm.
- Updated dependencies
  - @backstage/config-loader@1.11.7-next.2

## 0.1.53-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.11.7-next.0
  - @backstage/backend-plugin-api@1.13.0-next.0

## 0.1.52

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/backend-plugin-api@1.12.1
  - @backstage/config-loader@1.11.6

## 0.1.52-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.12.1-next.0

## 0.1.51

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.12.0
  - @backstage/config-loader@1.11.5

## 0.1.51-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.12.0-next.1
  - @backstage/config-loader@1.11.5-next.0

## 0.1.51-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.11.1-next.0

## 0.1.50

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.11.0
  - @backstage/config-loader@1.11.4

## 0.1.50-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.11.0-next.1

## 0.1.50-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.10.2-next.0
  - @backstage/config-loader@1.11.4-next.0

## 0.1.49

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.10.1
  - @backstage/config-loader@1.11.3

## 0.1.49-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.10.1-next.1
  - @backstage/config-loader@1.11.3-next.0

## 0.1.49-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.10.1-next.0

## 0.1.48

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.11.2
  - @backstage/backend-plugin-api@1.10.0

## 0.1.48-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.11.2-next.0
  - @backstage/backend-plugin-api@1.10.0-next.1

## 0.1.48-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.10.0-next.0

## 0.1.47

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.11.0
  - @backstage/backend-plugin-api@1.9.3

## 0.1.47-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.11.0-next.0
  - @backstage/backend-plugin-api@1.9.3-next.0

## 0.1.46

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.9.2
  - @backstage/config-loader@1.10.12

## 0.1.46-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.9.2-next.0

## 0.1.45

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.9.1
  - @backstage/config-loader@1.10.11

## 0.1.45-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.9.1-next.0
  - @backstage/config-loader@1.10.11-next.0

## 0.1.44

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.9.0
  - @backstage/config-loader@1.10.10

## 0.1.44-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.9.0-next.1

## 0.1.44-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.8.1-next.0
  - @backstage/config-loader@1.10.10-next.0

## 0.1.43

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.8.0
  - @backstage/config-loader@1.10.9

## 0.1.43-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.8.0-next.1

## 0.1.43-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.9-next.0
  - @backstage/backend-plugin-api@1.7.1-next.0

## 0.1.42

### Patch Changes

- 7455dae: Use node prefix on native imports
- Updated dependencies
  - @backstage/backend-plugin-api@1.7.0
  - @backstage/config-loader@1.10.8

## 0.1.42-next.0

### Patch Changes

- 7455dae: Use node prefix on native imports
- Updated dependencies
  - @backstage/backend-plugin-api@1.7.0-next.0
  - @backstage/config-loader@1.10.8-next.0

## 0.1.41

### Patch Changes

- 9ccf84e: Updated plugin metadata.
- Updated dependencies
  - @backstage/backend-plugin-api@1.6.1

## 0.1.40

### Patch Changes

- de96a60: chore(deps): bump `express` from 4.21.2 to 4.22.0
- Updated dependencies
  - @backstage/backend-plugin-api@1.6.0
  - @backstage/config-loader@1.10.7

## 0.1.40-next.1

### Patch Changes

- de96a60: chore(deps): bump `express` from 4.21.2 to 4.22.0
- Updated dependencies
  - @backstage/backend-plugin-api@1.6.0-next.1
  - @backstage/config-loader@1.10.7-next.1

## 0.1.40-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.5.1-next.0
  - @backstage/config-loader@1.10.7-next.0

## 0.1.39

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.5.0
  - @backstage/config-loader@1.10.6

## 0.1.39-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.5.0-next.1

## 0.1.39-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.6-next.0
  - @backstage/backend-plugin-api@1.4.5-next.0

## 0.1.38

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.5
  - @backstage/backend-plugin-api@1.4.4

## 0.1.38-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.4-next.0
  - @backstage/backend-plugin-api@1.4.4-next.0

## 0.1.37

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.3
  - @backstage/backend-plugin-api@1.4.3

## 0.1.37-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.3-next.0

## 0.1.37-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.4.3-next.0

## 0.1.36

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.4.2

## 0.1.36-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.4.2-next.0
  - @backstage/config-loader@1.10.2

## 0.1.35

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.2
  - @backstage/backend-plugin-api@1.4.1

## 0.1.35-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.2-next.0
  - @backstage/backend-plugin-api@1.4.1-next.0

## 0.1.34

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.4.0
  - @backstage/config-loader@1.10.1

## 0.1.34-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.4.0-next.1
  - @backstage/config-loader@1.10.1

## 0.1.34-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.4.0-next.0
  - @backstage/config-loader@1.10.1

## 0.1.33

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.3.1
  - @backstage/config-loader@1.10.1

## 0.1.33-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.3.1-next.2
  - @backstage/config-loader@1.10.1-next.0

## 0.1.33-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.3.1-next.1
  - @backstage/config-loader@1.10.1-next.0

## 0.1.33-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.3.1-next.0
  - @backstage/config-loader@1.10.0

## 0.1.32

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.3.0
  - @backstage/config-loader@1.10.0

## 0.1.31

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.0
  - @backstage/backend-plugin-api@1.2.1

## 0.1.31-next.2

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.0-next.0
  - @backstage/backend-plugin-api@1.2.1-next.1

## 0.1.31-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.2.1-next.1
  - @backstage/config-loader@1.9.6

## 0.1.31-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.2.1-next.0
  - @backstage/config-loader@1.9.6

## 0.1.30

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.9.6
  - @backstage/backend-plugin-api@1.2.0

## 0.1.30-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.2.0-next.2
  - @backstage/config-loader@1.9.6-next.0

## 0.1.30-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.2.0-next.1
  - @backstage/config-loader@1.9.6-next.0

## 0.1.30-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.9.6-next.0
  - @backstage/backend-plugin-api@1.2.0-next.0

## 0.1.29

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.9.5
  - @backstage/backend-plugin-api@1.1.1

## 0.1.29-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.1.1-next.1
  - @backstage/config-loader@1.9.5-next.1

## 0.1.29-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.9.5-next.0
  - @backstage/backend-plugin-api@1.1.1-next.0

## 0.1.28

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.1.0
  - @backstage/config-loader@1.9.3

## 0.1.28-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.1.0-next.2
  - @backstage/config-loader@1.9.3-next.1

## 0.1.28-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.9.3-next.0
  - @backstage/backend-plugin-api@1.1.0-next.1

## 0.1.28-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.0.3-next.0
  - @backstage/config-loader@1.9.2

## 0.1.27

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.9.2
  - @backstage/backend-plugin-api@1.0.2

## 0.1.27-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.0.2-next.2
  - @backstage/config-loader@1.9.2-next.0

## 0.1.27-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.0.2-next.1
  - @backstage/config-loader@1.9.2-next.0

## 0.1.27-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.0.2-next.0
  - @backstage/config-loader@1.9.1

## 0.1.26

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.0.1
  - @backstage/config-loader@1.9.1

## 0.1.26-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.0.1-next.1
  - @backstage/config-loader@1.9.1

## 0.1.26-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.0.1-next.0
  - @backstage/config-loader@1.9.1

## 0.1.25

### Patch Changes

- d3f79d1: Fixing dependency metadata with the new `@backstage/plugin-app` package
- Updated dependencies
  - @backstage/backend-plugin-api@1.0.0
  - @backstage/config-loader@1.9.1

## 0.1.25-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.0.0-next.2
  - @backstage/config-loader@1.9.1-next.0

## 0.1.25-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.9.0-next.1
  - @backstage/config-loader@1.9.0

## 0.1.25-next.0

### Patch Changes

- d3f79d1: Fixing dependency metadata with the new `@backstage/plugin-app` package
- Updated dependencies
  - @backstage/backend-plugin-api@0.9.0-next.0
  - @backstage/config-loader@1.9.0

## 0.1.23

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.8.0
  - @backstage/config-loader@1.9.0

## 0.1.23-next.3

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.8.0-next.3
  - @backstage/config-loader@1.9.0-next.2

## 0.1.23-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.8.0-next.2
  - @backstage/config-loader@1.9.0-next.2

## 0.1.23-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.9.0-next.1
  - @backstage/backend-plugin-api@0.7.1-next.1

## 0.1.23-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.8.2-next.0
  - @backstage/backend-plugin-api@0.7.1-next.0

## 0.1.22

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.7.0
  - @backstage/config-loader@1.8.1

## 0.1.22-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.22-next.1
  - @backstage/config-loader@1.8.1

## 0.1.21-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.21-next.0
  - @backstage/config-loader@1.8.1

## 0.1.19

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/backend-plugin-api@0.6.19
  - @backstage/config-loader@1.8.1

## 0.1.19-next.2

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/backend-plugin-api@0.6.19-next.3
  - @backstage/config-loader@1.8.1-next.0

## 0.1.19-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.19-next.2
  - @backstage/config-loader@1.8.0

## 0.1.19-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.19-next.0
  - @backstage/config-loader@1.8.0

## 0.1.18

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.18

## 0.1.18-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.8.0
  - @backstage/backend-plugin-api@0.6.18-next.1

## 0.1.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.18-next.0
  - @backstage/config-loader@1.8.0

## 0.1.17

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.8.0
  - @backstage/backend-plugin-api@0.6.17

## 0.1.17-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.17-next.1
  - @backstage/config-loader@1.8.0-next.0

## 0.1.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.8.0-next.0
  - @backstage/backend-plugin-api@0.6.17-next.0

## 0.1.16

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.16
  - @backstage/config-loader@1.7.0

## 0.1.15

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.15
  - @backstage/config-loader@1.7.0

## 0.1.14

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.14
  - @backstage/config-loader@1.7.0

## 0.1.14-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.14-next.2
  - @backstage/config-loader@1.7.0-next.1

## 0.1.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.7.0-next.1
  - @backstage/backend-plugin-api@0.6.14-next.1

## 0.1.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.13-next.0
  - @backstage/config-loader@1.6.3-next.0

## 0.1.10

### Patch Changes

- 8472188: Added or fixed the `repository` field in `package.json`.
- 6bb6f3e: Updated dependency `fs-extra` to `^11.2.0`.
  Updated dependency `@types/fs-extra` to `^11.0.0`.
- 54ad8e1: Allow the `app-backend` plugin to use a global configuration schema provided externally through an extension.
- Updated dependencies
  - @backstage/backend-plugin-api@0.6.10
  - @backstage/config-loader@1.6.2

## 0.1.10-next.3

### Patch Changes

- 8472188: Added or fixed the `repository` field in `package.json`.
- 54ad8e1: Allow the `app-backend` plugin to use a global configuration schema provided externally through an extension.
- Updated dependencies
  - @backstage/config-loader@1.6.2-next.0
  - @backstage/backend-plugin-api@0.6.10-next.3

## 0.1.10-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.10-next.2

## 0.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.10-next.1

## 0.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.10-next.0

## 0.1.9

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.9

## 0.1.9-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.9-next.2

## 0.1.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.9-next.1

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.9-next.0

## 0.1.8

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.8

## 0.1.8-next.3

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.8-next.3

## 0.1.8-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.8-next.2

## 0.1.8-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.8-next.1

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.8-next.0

## 0.1.7

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.7

## 0.1.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.7-next.2

## 0.1.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.7-next.1

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.7-next.0

## 0.1.6

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.6

## 0.1.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.6-next.2

## 0.1.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.5-next.1

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.5-next.0

## 0.1.3

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.3

## 0.1.3-next.3

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.3-next.3

## 0.1.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.3-next.2

## 0.1.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.3-next.1

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.2-next.0

## 0.1.0

### Minor Changes

- 9fbe95ef6503: Added the `app` plugin node library, initially providing an extension point that can be used to configure a static fallback handler.

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.0

## 0.1.0-next.0

### Minor Changes

- 9fbe95ef6503: Added the `app` plugin node library, initially providing an extension point that can be used to configure a static fallback handler.

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.0-next.2
