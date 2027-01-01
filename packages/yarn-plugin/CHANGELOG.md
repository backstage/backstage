# yarn-plugin-backstage

## 0.0.18-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.4.2-next.0
  - @backstage/cli-common@0.4.1-next.1

## 0.0.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.4.1-next.0

## 0.0.17

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/errors@1.4.1
  - @backstage/release-manifests@0.0.17

## 0.0.16

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.4.0
  - @backstage/release-manifests@0.0.16
  - @backstage/cli-common@0.3.3

## 0.0.16-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/cli-common@0.3.3-next.0

## 0.0.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/release-manifests@0.0.16-next.0

## 0.0.15

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.2
  - @backstage/release-manifests@0.0.15
  - @backstage/cli-common@0.3.2

## 0.0.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/release-manifests@0.0.15-next.0

## 0.0.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.2-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.0.14

### Patch Changes

- Updated dependencies
  - @backstage/release-manifests@0.0.14

## 0.0.13

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0

## 0.0.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0-next.0

## 0.0.12

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/cli-common@0.2.2

## 0.0.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/cli-common@0.2.2-next.0
  - @backstage/release-manifests@0.0.13

## 0.0.11

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/cli-common@0.2.1

## 0.0.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/cli-common@0.2.1-next.1

## 0.0.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/errors@1.2.7
  - @backstage/release-manifests@0.0.13

## 0.0.10

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.0

## 0.0.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.0-next.0
  - @backstage/errors@1.2.7
  - @backstage/release-manifests@0.0.13

## 0.0.9

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.18

## 0.0.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.18-next.0
  - @backstage/errors@1.2.7
  - @backstage/release-manifests@0.0.13

## 0.0.8

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.16

## 0.0.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.16-next.0
  - @backstage/release-manifests@0.0.13
  - @backstage/errors@1.2.7

## 0.0.7

### Patch Changes

- d6084b8: Fixed a bug that would prevent the yarn plugin from installing new dependencies with the `backstage:^` protocol.

## 0.0.7-next.0

### Patch Changes

- d6084b8: Fixed a bug that would prevent the yarn plugin from installing new dependencies with the `backstage:^` protocol.

## 0.0.6

### Patch Changes

- a0f9e4e: added functionality so that adding or updating a backstage dependency to a package would maintain the "backstage:^" placeholder for the version.
- Updated dependencies
  - @backstage/cli-common@0.1.15
  - @backstage/release-manifests@0.0.13

## 0.0.5

### Patch Changes

- fd70d86: Add both `npm:` and `backstage:` ranges to the lockfile to ensure compatibility with tools that parse the lockfile and ensure dependencies stay locked when building dist workspaces.
- Updated dependencies
  - @backstage/release-manifests@0.0.13
  - @backstage/cli-common@0.1.15

## 0.0.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/release-manifests@0.0.13-next.0
  - @backstage/cli-common@0.1.15

## 0.0.5-next.0

### Patch Changes

- fd70d86: Add both `npm:` and `backstage:` ranges to the lockfile to ensure compatibility with tools that parse the lockfile and ensure dependencies stay locked when building dist workspaces.
- Updated dependencies
  - @backstage/cli-common@0.1.15
  - @backstage/release-manifests@0.0.12

## 0.0.4

### Patch Changes

- 48cc7c5: Use yarn's built-in http utilities for fetching release manifests
- ac91864: Switch to using `reduceDependency` hook to replace `backstage:^` versions. This
  makes the same yarn.lock file valid whether or not the plugin is installed.
- ee49cb4: Fixed path resolution on windows
- Updated dependencies
  - @backstage/release-manifests@0.0.12
  - @backstage/cli-common@0.1.15

## 0.0.4-next.1

### Patch Changes

- 48cc7c5: Use yarn's built-in http utilities for fetching release manifests
- Updated dependencies
  - @backstage/release-manifests@0.0.12-next.1
  - @backstage/cli-common@0.1.15

## 0.0.4-next.0

### Patch Changes

- 27600c2: Verify type of `beforeWorkspacePacking` hook signature
- d8bd6f5: Cherry-pick lodash method to reduce bundle size
- 344c591: Use native `Array.some` instead of lodash to reduce bundle size
- 9296a33: Remove dependency on `chalk` to reduce bundle size
- 9017481: Move Backstage version to parameter in bound descriptor for better
  compatibility with third-party lockfile parsing tools
- Updated dependencies
  - @backstage/release-manifests@0.0.12-next.0
  - @backstage/cli-common@0.1.15

## 0.0.3

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.15
  - @backstage/release-manifests@0.0.11

## 0.0.3-next.0

### Patch Changes

- aba538d: Do not throw when descriptors are already bound in bindDescriptor
- Updated dependencies
  - @backstage/cli-common@0.1.15-next.0
  - @backstage/release-manifests@0.0.11

## 0.0.2

### Patch Changes

- a8bd401: Validate version of yarn in plugin to ensure compatibility
- b207f69: Memoize fetching of release manifest
- 9e29186: Ensure plugin works correctly when running yarn dedupe
- bd32d5a: Add additional check before packing workspace to verify that all backstage:^ versions have been removed.
- Updated dependencies
  - @backstage/cli-common@0.1.14
  - @backstage/release-manifests@0.0.11

## 0.0.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.14
  - @backstage/release-manifests@0.0.11

## 0.0.1-next.0

### Patch Changes

- Initial release
- Updated dependencies
  - @backstage/cli-common@0.1.14-next.0
  - @backstage/release-manifests@0.0.11
