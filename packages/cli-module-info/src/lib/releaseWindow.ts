/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import semver from 'semver';
import {
  getManifestByReleaseLine,
  getManifestByVersion,
  type GetManifestByReleaseLineOptions,
  type ReleaseManifest,
} from '@backstage/release-manifests';

/** The fetch signature both manifest loaders accept, used to inject a fixture. */
export type ReleaseManifestFetch = NonNullable<
  GetManifestByReleaseLineOptions['fetch']
>;

/**
 * How many release lines to scan, counting the anchor's own line. A long-lived
 * app would otherwise walk every line since its release, which is one request
 * per line.
 */
export const MAX_RELEASE_LINES = 25;

/**
 * How many patch releases to probe per line before giving up. A line usually has
 * five to seven. The guard is here so that a mirror that answers every request
 * cannot make the scan run forever.
 */
export const MAX_PATCHES_PER_LINE = 20;

/**
 * How many patch releases in a row may be missing before a line is treated as
 * finished.
 *
 * A release line can have a hole: `1.45.4` was never published, and `1.45.5` and
 * `1.45.6` exist. Ending the line at the first gap would never read those, so a
 * single gap is walked over and two in a row end the line. That costs one extra
 * request per line, and no published line seen so far has two gaps side by side.
 */
export const MAX_CONSECUTIVE_MISSES = 2;

/**
 * The releases an app is compared against: its own release first, then every
 * release line up to the newest one.
 *
 * The walk starts at the release in `backstage.json` rather than a fixed window
 * of recent releases, because the interesting case is an app that has fallen
 * behind and is picking up packages from releases it did not mean to move to.
 */
export type ReleaseWindow = {
  /** The manifests that could be fetched, oldest first. The anchor is first. */
  manifests: ReleaseManifest[];
  /** The newest release, when it could be determined. */
  newest?: string;
  /** Release versions that were expected in the window but could not be fetched. */
  missing: string[];
  /** True when the anchor and every line up to the newest release were scanned. */
  complete: boolean;
  /** True when the line cap cut the walk short. */
  truncated: boolean;
};

export type FetchReleaseWindowOptions = {
  /** The manifest for the release in `backstage.json`. */
  anchor: ReleaseManifest;
  versionsBaseUrl?: string;
  maxLines?: number;
  fetch?: ReleaseManifestFetch;
  /** Called once before the first network request, for a progress line. */
  onProgress?: (message: string) => void;
};

/** What a scan of the release window resolved. */
export type EarliestReleases = {
  /** The release each installed version first appeared in, keyed by `name@version`. */
  earliest: Map<string, string>;
  /**
   * Release versions whose manifest could not be fetched, which ended the scan
   * before it was finished. A release that does not exist is not an entry here.
   */
  unavailable: string[];
};

/**
 * Collects the release manifests from the anchor's line up to the newest release.
 *
 * The newest release comes from the `main` release line, which is a single
 * request and is the same tag `versions:bump` resolves. Walking `.0` releases
 * until one 404s would find the same version for two requests and half a second
 * more, and a 404 from the versions host still costs the GitHub fallback.
 */
export async function fetchReleaseWindow(
  options: FetchReleaseWindowOptions,
): Promise<ReleaseWindow> {
  const { anchor, versionsBaseUrl, fetch: fetchFn } = options;
  const maxLines = options.maxLines ?? MAX_RELEASE_LINES;

  const anchorVersion = semver.parse(anchor.releaseVersion);
  if (!anchorVersion) {
    throw new Error(
      `The release ${anchor.releaseVersion} is not a valid release version`,
    );
  }

  options.onProgress?.('Fetching release manifests...');

  let newest: ReleaseManifest;
  try {
    newest = await getManifestByReleaseLine({
      releaseLine: 'main',
      versionsBaseUrl,
      fetch: fetchFn,
    });
  } catch {
    // Without the newest release there is no window to walk, so the caller falls
    // back to the anchor comparison rather than reporting a partial scan.
    return {
      manifests: [anchor],
      missing: ['main'],
      complete: false,
      truncated: false,
    };
  }

  const newestVersion = semver.parse(newest.releaseVersion);
  const manifests: ReleaseManifest[] = [anchor];
  const missing: string[] = [];
  let truncated = false;

  if (!newestVersion) {
    return {
      manifests,
      newest: newest.releaseVersion,
      missing: [],
      complete: false,
      truncated: false,
    };
  }

  // A major version bump ends the walk: release lines restart at `.0`, so the
  // lines in between do not exist under the anchor's major.
  const lines: string[] = [];
  if (newestVersion.major === anchorVersion.major) {
    // An anchor on the next line has a stable release the walk would otherwise
    // never ask for: the lines below start at the minor after it, and the patch
    // probes start after the anchor's own patch, which is `.0` for a prerelease.
    // Without this, a package that moved to `1.49.0` is attributed to `1.50.0`.
    if (anchorVersion.prerelease.length > 0) {
      const stable = `${anchorVersion.major}.${anchorVersion.minor}.0`;
      if (stable === newest.releaseVersion) {
        // The main tag already answered with exactly this release, so it joins
        // the window without a second request for the same manifest.
        manifests.push(newest);
      } else if (semver.lt(stable, newest.releaseVersion)) {
        lines.push(stable);
      }
    }

    const lastMinor = newestVersion.minor;
    const cap = anchorVersion.minor + maxLines - 1;
    if (lastMinor > cap) {
      truncated = true;
    }
    for (
      let minor = anchorVersion.minor + 1;
      minor <= Math.min(lastMinor, cap);
      minor++
    ) {
      lines.push(`${anchorVersion.major}.${minor}.0`);
    }
  } else {
    truncated = true;
    manifests.push(newest);
  }

  // Every line boundary exists, so these can run together instead of one at a
  // time. The patches in the next step depend on each other and stay sequential.
  const results = await Promise.allSettled(
    lines.map(version =>
      getManifestByVersion({ version, versionsBaseUrl, fetch: fetchFn }),
    ),
  );
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      manifests.push(result.value);
    } else {
      missing.push(lines[index]);
    }
  });

  manifests.sort((a, b) => compareReleaseVersions(a, b));

  return {
    manifests,
    newest: newest.releaseVersion,
    missing,
    complete: missing.length === 0 && !truncated,
    truncated,
  };
}

/**
 * The release each installed version first appeared in, keyed by
 * `name@version`.
 *
 * Line boundaries answer most versions, but a package that was introduced or
 * updated in a patch release matches no `.0` manifest until the next line, so
 * the patches of every line are probed as well. The releases are walked oldest
 * first, and a line is only recorded once its own patches have been probed,
 * because a version usually survives several releases: recording the next line
 * first would blame the release that kept the version rather than the patch
 * that introduced it. Probing stops once `MAX_CONSECUTIVE_MISSES` releases in a
 * row do not exist, which is how a line ends. Versions still unmatched are left
 * out, and the caller keeps the comparison against the anchor for those.
 *
 * `installed` is a set of `name@version` keys, and should hold only the versions
 * the caller still needs placed. Anything it can already answer stays out, or
 * the scan keeps probing lines for a version no manifest will ever contain.
 */
export async function findEarliestReleases(
  window: ReleaseWindow,
  installed: ReadonlySet<string>,
  options: Omit<FetchReleaseWindowOptions, 'anchor' | 'maxLines'> = {},
): Promise<EarliestReleases> {
  const { versionsBaseUrl, fetch: fetchFn } = options;

  const earliest = new Map<string, string>();
  const unavailable: string[] = [];
  const pending = new Set(installed);
  if (pending.size === 0) {
    return { earliest, unavailable };
  }

  const record = (manifest: ReleaseManifest) => {
    for (const pkg of manifest.packages) {
      const key = `${pkg.name}@${pkg.version}`;
      if (pending.delete(key)) {
        earliest.set(key, manifest.releaseVersion);
      }
    }
  };

  const loaded = new Map<string, ReleaseManifest>();
  const probed = new Set<string>();
  let stopped = false;

  let index = 0;
  while (index < window.manifests.length && !stopped) {
    const first = window.manifests[index];
    const line = releaseLineOf(first);

    // Record every manifest on this line before probing its patches. A
    // prerelease anchor sorts before the stable release it leads to, so reading
    // only the first entry of the line would probe past a stable release that
    // ships the version being looked for.
    do {
      const manifest = window.manifests[index++];
      loaded.set(manifest.releaseVersion, manifest);
      record(manifest);
    } while (
      index < window.manifests.length &&
      releaseLineOf(window.manifests[index]) === line
    );

    if (pending.size === 0) {
      break;
    }

    const lineVersion = semver.parse(first.releaseVersion);
    if (!lineVersion || probed.has(line)) {
      continue;
    }
    probed.add(line);

    // The anchor can itself be a patch release, in which case its own patches
    // start after it rather than at `.1`.
    let patch = lineVersion.patch + 1;
    let misses = 0;
    for (; patch <= MAX_PATCHES_PER_LINE; patch++) {
      if (pending.size === 0) {
        break;
      }
      const version = `${lineVersion.major}.${lineVersion.minor}.${patch}`;
      let patchManifest = loaded.get(version);
      if (!patchManifest) {
        try {
          patchManifest = await getManifestByVersion({
            version,
            versionsBaseUrl,
            fetch: fetchFn,
          });
        } catch (error) {
          if (!isMissingRelease(error)) {
            // Any other failure means the scan stopped early, so it is reported
            // rather than being mistaken for the end of the line.
            unavailable.push(version);
            stopped = true;
            break;
          }
          // A release that does not exist is how the probe learns where a line
          // stops, but a single gap is not the end: lines have holes. Only
          // MAX_CONSECUTIVE_MISSES gaps in a row end the line.
          misses += 1;
          if (misses >= MAX_CONSECUTIVE_MISSES) {
            break;
          }
          continue;
        }
        loaded.set(version, patchManifest);
      }
      misses = 0;
      record(patchManifest);
    }
  }

  return { earliest, unavailable };
}

/** The `major.minor` a manifest belongs to, or its version when unparsable. */
function releaseLineOf(manifest: ReleaseManifest): string {
  const version = semver.parse(manifest.releaseVersion);
  return version
    ? `${version.major}.${version.minor}`
    : manifest.releaseVersion;
}

/**
 * Whether a manifest fetch failed because the release does not exist, which is
 * how the patch probe learns where a line ends.
 *
 * `getManifestByVersion` in `@backstage/release-manifests` throws that message
 * for a 404 from either host and `Unexpected response status …` for anything
 * else, so the two failure kinds are only distinguishable by the message.
 */
function isMissingRelease(error: unknown): boolean {
  return (
    error instanceof Error && error.message.startsWith('No release found for ')
  );
}

function compareReleaseVersions(
  a: { releaseVersion: string },
  b: { releaseVersion: string },
): number {
  const validA = semver.valid(a.releaseVersion);
  const validB = semver.valid(b.releaseVersion);
  if (validA && validB) {
    return semver.compare(a.releaseVersion, b.releaseVersion);
  }
  return a.releaseVersion.localeCompare(b.releaseVersion);
}
