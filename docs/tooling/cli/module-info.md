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
  @backstage/app-defaults                                    1.8.0    >  1.7.5
  @backstage/backend-app-api                                 1.9.0    >  1.5.0
  @backstage/backend-defaults                                0.15.2   =  0.15.2
  @backstage/backend-openapi-utils                           0.6.10   >  0.6.6
                                                             0.7.4    >
  @backstage/connections                                     0.4.2       ---
  @backstage/plugin-signals-react                            0.0.19   =  0.0.19
  (98 packages / 127 versions: 14 match, 111 ahead, 0 behind, 2 not in release)

111 package versions come from a later release than 1.48.0:
  @backstage/app-defaults                                    1.8.0   from 1.57.0
  @backstage/backend-app-api                                 1.9.0   from 1.57.0
  ...
  (101 more, see --format json)

Scanned 10 release manifests, 1.48.0 to 1.57.4.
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

A release manifest only describes `@backstage/*` packages. Anything else the
plain table lists, which is whatever `--include` matches and any other package
with a `backstage` field, is still listed with `--release-map`, with the symbol
and the release column left blank and counted as `not compared` in the summary.
That keeps the row count the same as without the flag, so a package does not
disappear from the output because the flag cannot say anything about it.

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
line at a time to the newest release. Each line's patch releases are checked
before the next line is read, because a package version usually survives several
releases: reading the next line first would name the release that kept the
version rather than the patch that introduced it. That is what places a package
that was introduced or bumped by a patch release. Release lines can have holes,
so a single missing patch release is walked over and a line ends only after two
misses in a row: `1.45.4` was never published, and stopping at it would never read
`1.45.5` or `1.45.6`. Up to 25 release lines are scanned, counting the anchor's
own line.

Only versions ahead of the release in `backstage.json` are looked for, because
the comparison already answers everything else. A version at, behind, or absent
from the anchor can never appear in a later manifest, and asking for it would
keep every line's patch probe running to the end for an answer the comparison
already gave.

An app that follows the next line names a prerelease in `backstage.json`, such as
`1.49.0-next.2`. The walk starts after that minor, and a prerelease has no patches
below it to probe, so the stable release of the same line, `1.49.0`, is fetched
explicitly. Without it a package that moved to the version in `1.49.0` would be
blamed on `1.50.0`. That stable line counts against the 25 line cap.

Treat this as a best-effort troubleshooting aid rather than an authoritative
record:

- It needs network access and can take a while; a project several releases
  behind takes a few dozen requests and a few seconds.
- If a manifest cannot be fetched, the comparison against the release in
  `backstage.json` is still printed, and the last line says how many manifests
  were unavailable or that the scan stopped early. A patch release that does not
  exist is how a line ends and is not counted; any other failure, a server error
  or a dropped connection, stops the scan there and is counted, so the count and
  the `complete` flag stay true to what was read.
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
per release. The statuses stay named rather than symbolic in JSON, and a package
no manifest describes reads `notCompared` rather than being left out.

```json
{
  "dependencies": {
    "@backstage/plugin-catalog-backend": [
      {
        "version": "3.9.3",
        "releaseStatus": "ahead",
        "releasePackageVersion": "3.4.0",
        "fromRelease": "1.54.11"
      }
    ]
  },
  "releaseMap": {
    "releaseVersion": "1.48.0",
    "window": {
      "from": "1.48.0",
      "to": "1.57.4",
      "manifestCount": 10,
      "complete": true
    },
    "counts": {
      "at": 14,
      "ahead": 111,
      "behind": 0,
      "absent": 2,
      "unknown": 0,
      "notCompared": 0
    },
    "earliestReleases": {
      "1.48.1": 1,
      "1.48.3": 1,
      "1.48.4": 1,
      "1.48.6": 1,
      "1.49.0": 2,
      "1.49.1": 1,
      "1.49.2": 1,
      "1.49.5": 1,
      "1.49.7": 1,
      "1.50.0": 3,
      "1.50.2": 2,
      "1.50.3": 1,
      "1.50.5": 1,
      "1.52.0": 1,
      "1.54.0": 3,
      "1.54.6": 1,
      "1.54.11": 1,
      "1.55.0": 1,
      "1.56.0": 8,
      "1.56.6": 2,
      "1.57.0": 77
    }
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
