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
import type { ReleaseManifest } from '@backstage/release-manifests';
import type { ReleaseWindow } from './releaseWindow';

/**
 * How an installed package version compares with the version of the same
 * package in a Backstage release manifest.
 *
 * - `at`: the version the release shipped.
 * - `ahead`: newer than the release, which is what a caret range picks up once
 *   a later release is published.
 * - `behind`: older than the release.
 * - `absent`: the release does not contain the package at all.
 * - `unknown`: one of the two versions is not valid semver, which a lockfile can
 *   hold for a locally linked package.
 * - `notCompared`: the package is installed but outside what a release manifest
 *   describes, such as a community plugin matched by `--include`. It is listed so
 *   the table shows every installed package, with the comparison columns blank.
 */
export type ReleaseMapStatus =
  | 'at'
  | 'ahead'
  | 'behind'
  | 'absent'
  | 'unknown'
  | 'notCompared';

/** One version of a package that is installed, compared with the release. */
export type ReleaseMapVersion = {
  version: string;
  status: ReleaseMapStatus;
  /**
   * The release the version first appeared in, when it is newer than the release
   * the app is on and the scan found it. Absent for anything the scan resolved
   * to the anchor itself or could not resolve at all.
   */
  fromRelease?: string;
};

/**
 * One installed package, with every version of it that the lockfile resolved.
 * A package appears at more than one version when different packages that depend
 * on it declare ranges that do not overlap.
 */
export type ReleaseMapEntry = {
  name: string;
  versions: ReleaseMapVersion[];
  /** The version the release shipped, when it contains the package. */
  releasePackageVersion?: string;
};

/** Every installed package, compared with one release manifest. */
export type ReleaseMap = {
  releaseVersion: string;
  entries: ReleaseMapEntry[];
};

/** Counts per status, for the summary line. */
export type ReleaseMapCounts = Record<ReleaseMapStatus, number>;

/**
 * The symbol shown in the status column. One character, so the column costs a
 * single column of width and the table still fits 80 characters.
 */
const STATUS_SYMBOL: Record<ReleaseMapStatus, string> = {
  at: '=',
  ahead: '>',
  behind: '<',
  absent: ' ',
  unknown: '?',
  notCompared: ' ',
};

/** What the release column shows for a package the release does not contain. */
const ABSENT_RELEASE = '---';

/** The width the table is laid out for. */
const TABLE_WIDTH = 80;

/** What every row of a table starts with, before the name. */
const INDENT = '  ';

/** What separates one column from the next. */
const COLUMN_GAP = '  ';

/**
 * Compares one installed version with the version in the release manifest.
 */
export function classifyVersion(
  installedVersion: string,
  releasePackageVersion: string | undefined,
): ReleaseMapStatus {
  if (!releasePackageVersion) {
    return 'absent';
  }
  if (installedVersion === releasePackageVersion) {
    return 'at';
  }
  if (!semver.valid(installedVersion) || !semver.valid(releasePackageVersion)) {
    return 'unknown';
  }
  return semver.gt(installedVersion, releasePackageVersion)
    ? 'ahead'
    : 'behind';
}

/**
 * Compares every installed package against one release manifest.
 *
 * `installed` is package name to the versions resolved in the lockfile. Every
 * version is kept, because a package can appear at several at once.
 */
export function buildReleaseMap(options: {
  releaseVersion: string;
  manifest: Pick<ReleaseManifest, 'packages'>;
  installed: Iterable<[string, string[]]>;
}): ReleaseMap {
  const { releaseVersion, manifest, installed } = options;
  const releaseVersions = new Map(
    manifest.packages.map(pkg => [pkg.name, pkg.version]),
  );

  const entries: ReleaseMapEntry[] = [];
  for (const [name, versions] of installed) {
    const releasePackageVersion = releaseVersions.get(name);
    const sorted = [...new Set(versions)].sort(semverCompare);
    entries.push({
      name,
      versions: sorted.map(version => ({
        version,
        status: classifyVersion(version, releasePackageVersion),
      })),
      ...(releasePackageVersion ? { releasePackageVersion } : undefined),
    });
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));

  return { releaseVersion, entries };
}

/**
 * Adds the installed packages the map does not cover yet.
 *
 * `buildReleaseMap` only receives the packages a release manifest can describe,
 * which is `@backstage/*`. Plain `info` prints more than that: anything matching
 * `--include` and any other package with a `backstage` field. Widening the map
 * rather than the table keeps the text output listing the same packages as the
 * JSON output and the count under the table describing every row above it.
 */
export function addUncomparedPackages(
  map: ReleaseMap,
  installed: Iterable<[string, string[]]>,
): ReleaseMap {
  const entries = [...map.entries];
  const covered = new Set(entries.map(entry => entry.name));

  for (const [name, versions] of installed) {
    if (covered.has(name)) {
      continue;
    }
    entries.push({
      name,
      versions: [...new Set(versions)].sort(semverCompare).map(version => ({
        version,
        status: 'notCompared' as const,
      })),
    });
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));

  return { releaseVersion: map.releaseVersion, entries };
}

function semverCompare(a: string, b: string): number {
  if (semver.valid(a) && semver.valid(b)) {
    return semver.compare(a, b);
  }
  return a.localeCompare(b);
}

/** Counts of each status across every installed version in a map. */
export function countStatuses(map: ReleaseMap): ReleaseMapCounts {
  const counts: ReleaseMapCounts = {
    at: 0,
    ahead: 0,
    behind: 0,
    absent: 0,
    unknown: 0,
    notCompared: 0,
  };
  for (const entry of map.entries) {
    for (const item of entry.versions) {
      counts[item.status] += 1;
    }
  }
  return counts;
}

/** The one-character symbol for a status, for the status column. */
export function statusSymbol(status: ReleaseMapStatus): string {
  return STATUS_SYMBOL[status];
}

/**
 * Lays out the name column and a preformatted tail, which is the shape both
 * tables in this module have.
 *
 * The tail is measured rather than subtracted from the width by hand, so a
 * caller that changes what it prints cannot leave the width arithmetic behind.
 * A name that would push the row past the width goes on a line of its own, with
 * its tail underneath at the column every other tail starts at, rather than
 * being truncated. An empty name is the continuation row for a package that
 * resolved at several versions.
 */
function formatRows(
  rows: ReadonlyArray<{ name: string; tail: string }>,
  width: number,
): string[] {
  const tailWidth = Math.max(...rows.map(row => row.tail.length));
  const nameWidth = Math.max(
    1,
    width - INDENT.length - COLUMN_GAP.length - tailWidth,
  );

  return rows.flatMap(({ name, tail }) => {
    const fits = name.length <= nameWidth;
    const lead = `${INDENT}${fits ? name : ''}`.padEnd(
      INDENT.length + nameWidth,
    );
    const line = `${lead}${COLUMN_GAP}${tail}`.trimEnd();
    return fits ? [line] : [`${INDENT}${name}`, line];
  });
}

/**
 * The rows of the dependency table, with the version the release ships and how
 * each installed version compares with it.
 *
 * A package with a single version gets one row. A package that resolved at
 * several versions gets the first on the name's row and the rest underneath, so
 * the name is not repeated and each version keeps its own status. Names too long
 * to leave room for the columns take their versions underneath as well.
 */
export function formatDependencyTable(
  map: ReleaseMap,
  width: number = TABLE_WIDTH,
): string[] {
  if (map.entries.length === 0) {
    return [];
  }

  const installedWidth = Math.max(
    ...map.entries.flatMap(entry =>
      entry.versions.map(item => item.version.length),
    ),
  );
  const releaseWidth = Math.max(
    ABSENT_RELEASE.length,
    ...map.entries.map(
      entry => (entry.releasePackageVersion ?? ABSENT_RELEASE).length,
    ),
  );

  const rows = map.entries.flatMap(entry => {
    // A package outside what a release manifest describes has nothing to show in
    // the release column, while one that was compared and is not in the release
    // reads `---`. The symbol column is blank for both, so the release column is
    // what tells them apart.
    const compared = entry.versions.some(item => item.status !== 'notCompared');
    const release = (
      compared ? entry.releasePackageVersion ?? ABSENT_RELEASE : ''
    ).padEnd(releaseWidth);
    return entry.versions.map((item, index) => ({
      // The release version is the same for every version of a package, so it
      // is printed once, on the row that names the package.
      name: index === 0 ? entry.name : '',
      tail: `${item.version.padEnd(installedWidth)}  ${statusSymbol(
        item.status,
      )}${index === 0 ? `  ${release}` : ''}`,
    }));
  });

  return formatRows(rows, width);
}

/**
 * The summary line under the table, so the counts sit with the table they
 * describe rather than in a section of their own.
 */
export function formatCounts(
  counts: ReleaseMapCounts,
  packageCount: number,
): string {
  const versions =
    counts.at +
    counts.ahead +
    counts.behind +
    counts.absent +
    counts.unknown +
    counts.notCompared;
  const parts = [
    `${counts.at} match`,
    `${counts.ahead} ahead`,
    `${counts.behind} behind`,
    `${counts.absent} not in release`,
  ];
  if (counts.unknown > 0) {
    parts.push(`${counts.unknown} unknown`);
  }
  if (counts.notCompared > 0) {
    parts.push(`${counts.notCompared} not compared`);
  }
  return `${packageCount} package${
    packageCount === 1 ? '' : 's'
  } / ${versions} version${versions === 1 ? '' : 's'}: ${parts.join(', ')}`;
}

/**
 * Records the release each drifting version first appeared in.
 *
 * Only versions ahead of the anchor get one. A version that matches the anchor
 * came from the anchor by definition, and a version behind it predates the
 * window the scan covers, so naming a release for either would be misleading.
 */
export function applyProvenance(
  map: ReleaseMap,
  earliest: ReadonlyMap<string, string>,
): ReleaseMap {
  return {
    releaseVersion: map.releaseVersion,
    entries: map.entries.map(entry => ({
      ...entry,
      versions: entry.versions.map(item => {
        const fromRelease = earliest.get(`${entry.name}@${item.version}`);
        return item.status === 'ahead' && fromRelease
          ? { ...item, fromRelease }
          : item;
      }),
    })),
  };
}

/**
 * How many installed versions came from each release, oldest release first.
 * Versions the scan did not resolve are not counted anywhere.
 */
export function countEarliestReleases(map: ReleaseMap): Record<string, number> {
  const counts = new Map<string, number>();
  for (const entry of map.entries) {
    for (const item of entry.versions) {
      if (item.fromRelease) {
        counts.set(item.fromRelease, (counts.get(item.fromRelease) ?? 0) + 1);
      }
    }
  }
  return Object.fromEntries(
    [...counts].sort(([a], [b]) => semverCompare(a, b)),
  );
}

/** How many drifting versions to name before pointing at the JSON output. */
export const PROVENANCE_LIMIT = 10;

/**
 * The block under the counts line: which release the drifting packages came
 * from, and how much of the release history was scanned to say so.
 *
 * A package that is ahead of the anchor but was not found in any scanned
 * manifest still gets a row, marked `unknown`, because it is the case that
 * matters most and silence would read as a bug.
 */
export function formatProvenance(
  map: ReleaseMap,
  window: ReleaseWindow,
  options: { width?: number; limit?: number } = {},
): string[] {
  const width = options.width ?? TABLE_WIDTH;
  const limit = options.limit ?? PROVENANCE_LIMIT;

  const drifting = map.entries.flatMap(entry =>
    entry.versions
      .filter(item => item.status === 'ahead')
      .map(item => ({
        name: entry.name,
        version: item.version,
        from: item.fromRelease ?? 'unknown',
      })),
  );

  const lines: string[] = [];

  if (drifting.length > 0) {
    const versions = drifting.length === 1 ? 'version comes' : 'versions come';
    lines.push('');
    lines.push(
      `${drifting.length} package ${versions} from a later release than ${map.releaseVersion}:`,
    );
    lines.push(...formatProvenanceRows(drifting.slice(0, limit), width));
    if (drifting.length > limit) {
      lines.push(`  (${drifting.length - limit} more, see --format json)`);
    }
  }

  lines.push('');
  lines.push(formatWindow(window));

  return lines;
}

/**
 * A single line naming the span that was scanned, so it is visible what the
 * comparison covered and what it did not.
 */
export function formatWindow(window: ReleaseWindow): string {
  const from = window.manifests[0]?.releaseVersion;
  if (!from || !window.newest) {
    return 'Scanned 1 release manifest; the newest release could not be determined.';
  }

  const count = window.manifests.length;
  const releases = `${count} release manifest${count === 1 ? '' : 's'}`;
  const notes: string[] = [];
  if (window.missing.length > 0) {
    notes.push(`${window.missing.length} unavailable`);
  }
  if (window.truncated) {
    notes.push('stopped early');
  }

  const span = count === 1 ? from : `${from} to ${window.newest}`;
  const note = notes.length > 0 ? ` (${notes.join(', ')})` : '';
  return `Scanned ${releases}, ${span}${note}.`;
}

function formatProvenanceRows(
  rows: Array<{ name: string; version: string; from: string }>,
  width: number,
): string[] {
  const versionWidth = Math.max(...rows.map(row => row.version.length));
  const fromWidth = Math.max(...rows.map(row => row.from.length));
  return formatRows(
    rows.map(row => ({
      name: row.name,
      tail: `${row.version.padEnd(versionWidth)}  from ${row.from.padEnd(
        fromWidth,
      )}`,
    })),
    width,
  );
}
