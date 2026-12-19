---
'@backstage/cli-module-info': patch
---

Added a `--release-map` flag to the `info` command, which compares the installed
`@backstage/*` package versions against the release named in `backstage.json`.

The dependency table gains the version that release ships and, for every
installed version, a symbol reporting whether it matches that release, is ahead
of it or behind it, or is not part of the release at all. A package installed at
more than one version lists each of them with its own symbol.

The releases between that one and the newest release are scanned as well, so a
package that is ahead of the release is reported with the release it first
appeared in, which is what makes an unintended version bump visible. The scan
needs network access and takes a few seconds on a project that has fallen several
releases behind; if a manifest cannot be fetched, the comparison against the
release in `backstage.json` still prints.

With `--format json`, each dependency entry gains `releaseStatus` and, where it
applies, `releasePackageVersion` and `fromRelease`, and a top-level `releaseMap`
key carries the counts and the scanned window.
