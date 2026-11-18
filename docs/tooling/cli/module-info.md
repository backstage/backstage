---
id: module-info
title: Info Module
description: CLI command for displaying environment and dependency information.
---

The info module (`@backstage/cli-module-info`) provides a command for outputting
debug information about your Backstage setup, useful when opening issues or
troubleshooting.

## info

Outputs debug information which is useful when opening an issue. Outputs system
information, Node.js and npm versions, CLI version and type (inside Backstage
repo or a created app), all `@backstage/*` package dependency versions, and any
packages that contain a `backstage` field in their `package.json`.

The command distinguishes between installed packages (from npm) and local
workspace packages, making it easier to understand your Backstage setup.

```text
Usage: backstage-cli info [options]

Options:
  --include <patterns...>  Glob patterns for additional packages to include
                           (e.g., @mycompany/backstage-*)
  --format <text|json>     Output format (default: text)
  --release-map            Compare installed package versions against the
                           release in backstage.json, fetching release
                           manifests from the network
  -h, --help               display help for command
```

### Examples

Output debug information to the console:

```bash
yarn backstage-cli info
```

Include additional packages matching a glob pattern:

```bash
yarn backstage-cli info --include "@mycompany/*"
```

Output as JSON:

```bash
yarn backstage-cli info --format json
```

Export JSON to a file for further processing:

```bash
yarn backstage-cli info --format json > backstage-info.json
```

Combine options to include custom packages and export to JSON:

```bash
yarn backstage-cli info --include "@mycompany/backstage-*" --include "@internal/*" --format json > debug-info.json
```

### Comparing against a release

Passing `--release-map` compares every installed `@backstage/*` package against
the release named in `backstage.json`. Each dependency gains the version that
release ships and a symbol saying how the installed version compares with it, a
summary line closes the table, and a block underneath reports which release the
packages that drifted came from.

It is off by default, because it fetches release manifests over the network.

```bash
yarn backstage-cli info --release-map
```

```text
  @backstage/backend-app-api                                 1.9.0    >  1.5.0
  @backstage/backend-defaults                                0.15.2   =  0.15.2
  @backstage/backend-openapi-utils                           0.6.10   >  0.6.6
                                                             0.7.4    >
  @backstage/connections                                     0.4.2       ---
  @backstage/plugin-signals-react                            0.0.19   =  0.0.19
  (98 packages / 127 versions: 14 match, 111 ahead, 0 behind, 2 not in release)

111 package versions come from a later release than 1.48.0:
  @backstage/backend-app-api                                 1.9.0    from 1.50.2
  @backstage/backend-defaults                                0.15.2   from 1.49.0
  ...
  (101 more, see --format json)

Scanned 12 release manifests, 1.48.0 to 1.57.2.
```

The symbol compares the installed version with the version of the same package
in that release:

- `=`, the version that release shipped;
- `>`, ahead of the release, which is the usual result of a caret range picking
  up a later release than the one `backstage.json` names;
- `<`, behind the release;
- blank, for a package the manifest does not contain, in which case the release
  column reads `---`;
- `?`, for a version that is not valid semver.

A package that resolved at more than one version keeps the release version on its
own row and lists the remaining versions underneath, each with its own symbol.
That is what catches a package installed both at the release's version and at a
newer one.

The block underneath only names packages that are ahead of the release, and it
stops after ten of them. It reads `from unknown` for a version that no scanned
release contains. That happens for a prerelease published from `master`, for a
locally linked package, and for a stable version that npm holds but no release
manifest includes, which is what a release attempt that was superseded before it
was tagged leaves behind.

#### How the releases are scanned

The scan starts at the release in `backstage.json` and walks forward one release
line at a time to the newest release. A version that no release line contains is
looked for in the patch releases of each line in turn, which is what places a
package that was introduced or bumped by a patch release. Up to 25 release lines
are scanned.

Treat this as a best-effort troubleshooting aid rather than an authoritative
record:

- It needs network access and can take a while; a project several releases
  behind takes a few dozen requests and a few seconds.
- If a manifest cannot be fetched, the comparison against the release in
  `backstage.json` is still printed, and the last line says how many manifests
  were unavailable or that the scan stopped early.
- The scan never runs when `BACKSTAGE_MANIFEST_FILE` is set, because that
  variable exists to keep the command off the network. Set
  `BACKSTAGE_VERSIONS_BASE_URL` to fetch from a mirror, as `versions:bump` does.

If the first manifest cannot be fetched, or `backstage.json` does not name a
release, the table is printed without the comparison and a line under the heading
says why.

With `--format json`, each dependency entry gains `releaseStatus` and, when the
release contains the package, `releasePackageVersion`. A version that came from a
later release also gains `fromRelease`. A top-level `releaseMap` key carries the
release version, the counts, the scanned window and a count of the versions found
per release. The statuses stay named rather than symbolic in JSON.

```json
{
  "dependencies": {
    "@backstage/plugin-catalog-backend": [
      {
        "version": "4.0.2",
        "releaseStatus": "ahead",
        "releasePackageVersion": "4.0.1",
        "fromRelease": "1.51.0"
      }
    ]
  },
  "releaseMap": {
    "releaseVersion": "1.48.0",
    "window": {
      "from": "1.48.0",
      "to": "1.57.2",
      "manifestCount": 12,
      "complete": true
    },
    "counts": {
      "at": 14,
      "ahead": 111,
      "behind": 0,
      "absent": 2,
      "unknown": 0
    },
    "earliestReleases": { "1.49.0": 8, "1.50.2": 3, "1.51.0": 100 }
  }
}
```

### JSON output format

When using `--format json`, the output is structured as follows:

```json
{
  "system": {
    "os": "Darwin 23.0.0 - darwin/arm64",
    "node": "v18.17.0",
    "yarn": "3.6.0",
    "cli": { "version": "0.27.0", "local": false },
    "backstage": "1.20.0"
  },
  "dependencies": {
    "@backstage/core-plugin-api": "1.8.0",
    "@backstage/plugin-catalog": "1.15.0"
  },
  "local": {
    "@mycompany/backstage-plugin-custom": "0.1.0"
  }
}
```
