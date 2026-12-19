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

import {
  addUncomparedPackages,
  applyProvenance,
  buildReleaseMap,
  classifyVersion,
  countEarliestReleases,
  countStatuses,
  formatCounts,
  formatDependencyTable,
  formatProvenance,
  formatWindow,
  statusSymbol,
  type ReleaseMapCounts,
} from './releaseMap';
import type { ReleaseWindow } from './releaseWindow';

const manifest = {
  packages: [
    { name: '@backstage/core-app-api', version: '1.16.0' },
    { name: '@backstage/plugin-catalog', version: '1.24.1' },
    { name: '@backstage/plugin-catalog-backend', version: '3.0.1' },
  ],
};

function build(
  installed: Array<[string, string[]]>,
  releaseVersion = '1.48.0',
) {
  return buildReleaseMap({ releaseVersion, manifest, installed });
}

describe('classifyVersion', () => {
  it('reports a package missing from the release as absent, whatever its version', () => {
    expect(classifyVersion('1.0.0', undefined)).toBe('absent');
  });

  it('compares versions against the release version', () => {
    expect(classifyVersion('1.24.1', '1.24.1')).toBe('at');
    expect(classifyVersion('1.25.0', '1.24.1')).toBe('ahead');
    expect(classifyVersion('1.24.0', '1.24.1')).toBe('behind');
    // A caret range picks up prereleases and later minors, which must still sort.
    expect(classifyVersion('1.25.0-next.1', '1.24.1')).toBe('ahead');
    expect(classifyVersion('2.0.0', '1.24.1')).toBe('ahead');
  });

  it('reports a version that is not valid semver as unknown rather than guessing', () => {
    expect(classifyVersion('workspace:^', '1.24.1')).toBe('unknown');
    expect(classifyVersion('1.24.1', 'not-a-version')).toBe('unknown');
  });
});

describe('buildReleaseMap', () => {
  it('keeps each package as one entry with every version that resolved, oldest first', () => {
    const map = build([
      ['@backstage/plugin-catalog-backend', ['3.0.2']],
      ['@backstage/plugin-catalog', ['1.25.0', '1.24.1', '1.24.1']],
      ['@backstage/core-app-api', ['1.15.0']],
      ['@backstage/plugin-search', ['1.4.3']],
    ]);

    expect(map.releaseVersion).toBe('1.48.0');
    expect(map.entries).toEqual([
      {
        name: '@backstage/core-app-api',
        versions: [{ version: '1.15.0', status: 'behind' }],
        releasePackageVersion: '1.16.0',
      },
      {
        name: '@backstage/plugin-catalog',
        versions: [
          { version: '1.24.1', status: 'at' },
          { version: '1.25.0', status: 'ahead' },
        ],
        releasePackageVersion: '1.24.1',
      },
      {
        name: '@backstage/plugin-catalog-backend',
        versions: [{ version: '3.0.2', status: 'ahead' }],
        releasePackageVersion: '3.0.1',
      },
      {
        name: '@backstage/plugin-search',
        versions: [{ version: '1.4.3', status: 'absent' }],
      },
    ]);
  });

  it('reports an empty install without inventing entries', () => {
    const map = build([]);

    expect(map.entries).toEqual([]);
    expect(formatDependencyTable(map)).toEqual([]);
  });
});

describe('countStatuses', () => {
  it('counts each status once per installed version', () => {
    const map = build([
      ['@backstage/plugin-catalog', ['1.24.1', '1.25.0']],
      ['@backstage/core-app-api', ['1.15.0']],
      ['@backstage/plugin-search', ['1.4.3']],
      ['@backstage/plugin-catalog-backend', ['2.0.0', '3.0.2']],
    ]);

    expect(countStatuses(map)).toEqual({
      at: 1,
      ahead: 2,
      behind: 2,
      absent: 1,
      unknown: 0,
      notCompared: 0,
    });
  });
});

describe('addUncomparedPackages', () => {
  it('adds the installed packages the comparison does not cover, in name order', () => {
    const map = addUncomparedPackages(
      build([['@backstage/plugin-catalog', ['1.24.1']]]),
      new Map([
        ['@backstage/plugin-catalog', ['1.24.1']],
        ['@mycompany/plugin-catalog', ['2.1.0']],
      ]),
    );

    expect(map.entries.map(entry => entry.name)).toEqual([
      '@backstage/plugin-catalog',
      '@mycompany/plugin-catalog',
    ]);
    expect(map.entries[1]).toEqual({
      name: '@mycompany/plugin-catalog',
      versions: [{ version: '2.1.0', status: 'notCompared' }],
    });
  });

  it('keeps every version of an added package, oldest first', () => {
    const map = addUncomparedPackages(build([]), [
      ['@mycompany/ui', ['2.0.0', '1.0.0']],
    ]);

    expect(map.entries[0].versions.map(item => item.version)).toEqual([
      '1.0.0',
      '2.0.0',
    ]);
  });
});

describe('statusSymbol', () => {
  it('gives every status a single character, leaving the two that have nothing to compare blank', () => {
    expect(statusSymbol('at')).toBe('=');
    expect(statusSymbol('ahead')).toBe('>');
    expect(statusSymbol('behind')).toBe('<');
    expect(statusSymbol('unknown')).toBe('?');
    expect(statusSymbol('absent')).toBe(' ');
    expect(statusSymbol('notCompared')).toBe(' ');
  });
});

describe('formatDependencyTable', () => {
  it('puts the installed version, its symbol and the release version on one row', () => {
    const lines = formatDependencyTable(
      build([
        ['@backstage/core-app-api', ['1.15.0']],
        ['@backstage/plugin-catalog', ['1.24.1']],
      ]),
    );

    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(
      /^ {2}@backstage\/core-app-api\s+1\.15\.0\s+<\s+1\.16\.0$/,
    );
    expect(lines[1]).toMatch(
      /^ {2}@backstage\/plugin-catalog\s+1\.24\.1\s+=\s+1\.24\.1$/,
    );
  });

  it('lists the versions of a package that resolved at more than one under its name, with a symbol each', () => {
    const lines = formatDependencyTable(
      build([['@backstage/plugin-catalog', ['1.24.1', '1.25.0', '2.0.0']]]),
    );

    // The name and the release version appear once; every version keeps its status.
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/^ {2}@backstage\/plugin-catalog\s+1\.24\.1\s+=/);
    expect(lines[0]).toContain('1.24.1');
    expect(lines[1]).toMatch(/^\s+1\.25\.0\s+>$/);
    expect(lines[2]).toMatch(/^\s+2\.0\.0\s+>$/);
    expect(lines.filter(line => line.includes('@backstage/')).length).toBe(1);
  });

  it('leaves the status blank and shows --- when the release does not contain the package', () => {
    const lines = formatDependencyTable(build([['@backstage/ui', ['0.9.0']]]));

    // No symbol, because there is nothing to compare against, and --- in the
    // release column, which the summary counts as "not in release".
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^ {2}@backstage\/ui\s+0\.9\.0\s+---$/);
    expect(lines[0]).not.toMatch(/[<>=?]/);
  });

  it('leaves the release column blank for a package no release describes', () => {
    const map = addUncomparedPackages(build([['@backstage/ui', ['0.9.0']]]), [
      ['@backstage/ui', ['0.9.0']],
      ['@mycompany/ui', ['2.1.0']],
    ]);

    const lines = formatDependencyTable(map);

    // `---` means the release was checked and does not contain the package. A
    // package the comparison never covered has neither a symbol nor `---`.
    expect(lines[0]).toMatch(/^ {2}@backstage\/ui\s+0\.9\.0\s+---$/);
    expect(lines[1]).toMatch(/^ {2}@mycompany\/ui\s+2\.1\.0$/);
  });

  it('keeps every row within the width, hanging the versions of a name too long to leave room', () => {
    const longName =
      '@backstage/plugin-catalog-backend-module-scaffolder-entity-model';
    const lines = formatDependencyTable(
      build([
        [longName, ['0.2.26']],
        ['@backstage/plugin-catalog', ['1.24.1', '1.25.0']],
      ]),
    );

    // The name takes a row of its own, then its versions follow underneath.
    const nameRow = lines.findIndex(line => line.trim() === longName);
    expect(nameRow).toBeGreaterThanOrEqual(0);
    expect(lines[nameRow + 1]).toMatch(/^\s+0\.2\.26\s+/);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(80);
    }
  });
});

describe('formatCounts', () => {
  const counts = (
    overrides: Partial<ReleaseMapCounts> = {},
  ): ReleaseMapCounts => ({
    at: 0,
    ahead: 0,
    behind: 0,
    absent: 0,
    unknown: 0,
    notCompared: 0,
    ...overrides,
  });

  it('summarises packages and versions, including the statuses at zero', () => {
    expect(formatCounts(counts({ at: 14, ahead: 111, absent: 2 }), 98)).toBe(
      '98 packages / 127 versions: 14 match, 111 ahead, 0 behind, 2 not in release',
    );
  });

  it('mentions unknown statuses only when there are some', () => {
    expect(formatCounts(counts({ at: 1 }), 1)).toBe(
      '1 package / 1 version: 1 match, 0 ahead, 0 behind, 0 not in release',
    );
    expect(formatCounts(counts({ at: 1, unknown: 1 }), 2)).toBe(
      '2 packages / 2 versions: 1 match, 0 ahead, 0 behind, 0 not in release, 1 unknown',
    );
  });

  it('counts packages it did not compare, and mentions them only when there are some', () => {
    expect(formatCounts(counts({ at: 1, notCompared: 2 }), 3)).toBe(
      '3 packages / 3 versions: 1 match, 0 ahead, 0 behind, 0 not in release, 2 not compared',
    );
    expect(formatCounts(counts({ at: 1 }), 1)).not.toContain('not compared');
  });
});

function releaseWindow(overrides: Partial<ReleaseWindow> = {}): ReleaseWindow {
  return {
    manifests: [
      { releaseVersion: '1.48.0', packages: [] },
      { releaseVersion: '1.50.0', packages: [] },
    ],
    newest: '1.50.0',
    missing: [],
    complete: true,
    truncated: false,
    ...overrides,
  };
}

describe('applyProvenance', () => {
  it('names a release only for the versions that are ahead of the anchor', () => {
    const map = build([
      ['@backstage/core-app-api', ['1.15.0']],
      ['@backstage/plugin-catalog', ['1.24.1', '1.25.0']],
      ['@backstage/plugin-catalog-backend', ['3.0.2']],
      ['@backstage/ui', ['0.9.0']],
    ]);

    const decorated = applyProvenance(
      map,
      new Map([
        ['@backstage/core-app-api@1.15.0', '1.50.0'],
        ['@backstage/plugin-catalog@1.24.1', '1.50.0'],
        ['@backstage/plugin-catalog@1.25.0', '1.50.0'],
        ['@backstage/plugin-catalog-backend@3.0.2', '1.50.0'],
        ['@backstage/ui@0.9.0', '1.50.0'],
      ]),
    );

    // Behind, at and absent all keep their comparison and gain nothing: naming a
    // release for them would say the wrong thing about where they came from.
    expect(decorated.entries.map(entry => entry.versions)).toEqual([
      [{ version: '1.15.0', status: 'behind' }],
      [
        { version: '1.24.1', status: 'at' },
        { version: '1.25.0', status: 'ahead', fromRelease: '1.50.0' },
      ],
      [{ version: '3.0.2', status: 'ahead', fromRelease: '1.50.0' }],
      [{ version: '0.9.0', status: 'absent' }],
    ]);
    // The original map is left alone.
    expect(map.entries[1].versions[1].fromRelease).toBeUndefined();
  });

  it('leaves a drifting version without a release when the scan did not find it', () => {
    const decorated = applyProvenance(
      build([['@backstage/plugin-catalog-backend', ['3.0.2']]]),
      new Map(),
    );

    expect(decorated.entries[0].versions[0]).toEqual({
      version: '3.0.2',
      status: 'ahead',
    });
  });
});

describe('countEarliestReleases', () => {
  it('counts versions per release, oldest release first', () => {
    const map = applyProvenance(
      build([
        ['@backstage/plugin-catalog', ['1.24.1', '1.25.0']],
        ['@backstage/plugin-catalog-backend', ['3.0.2', '3.1.0']],
        ['@backstage/core-app-api', ['1.15.0']],
      ]),
      new Map([
        ['@backstage/plugin-catalog@1.25.0', '1.50.0'],
        ['@backstage/plugin-catalog-backend@3.0.2', '1.49.0'],
        ['@backstage/plugin-catalog-backend@3.1.0', '1.50.0'],
        ['@backstage/core-app-api@1.15.0', '1.50.0'],
      ]),
    );

    // Only the ahead versions are counted, and the releases sort as versions.
    expect(countEarliestReleases(map)).toEqual({ '1.49.0': 1, '1.50.0': 2 });
  });
});

describe('formatProvenance', () => {
  it('is only the scanned window when nothing drifted', () => {
    const lines = formatProvenance(
      build([['@backstage/plugin-catalog', ['1.24.1']]]),
      releaseWindow(),
    );

    expect(lines).toEqual([
      '',
      'Scanned 2 release manifests, 1.48.0 to 1.50.0.',
    ]);
  });

  it('names the release each drifting version came from', () => {
    const map = applyProvenance(
      build([
        ['@backstage/plugin-catalog', ['1.24.1', '1.25.0']],
        ['@backstage/plugin-catalog-backend', ['3.0.2']],
      ]),
      new Map([
        ['@backstage/plugin-catalog@1.25.0', '1.50.0'],
        ['@backstage/plugin-catalog-backend@3.0.2', '1.49.0'],
      ]),
    );

    const lines = formatProvenance(map, releaseWindow());

    expect(lines[1]).toBe(
      '2 package versions come from a later release than 1.48.0:',
    );
    expect(lines[2]).toMatch(
      /^ {2}@backstage\/plugin-catalog\s+1\.25\.0\s+from 1\.50\.0$/,
    );
    expect(lines[3]).toMatch(
      /^ {2}@backstage\/plugin-catalog-backend\s+3\.0\.2\s+from 1\.49\.0$/,
    );
    expect(lines).toContain('Scanned 2 release manifests, 1.48.0 to 1.50.0.');
  });

  it('marks a drifting version the scan could not place, and caps the list', () => {
    const installed: Array<[string, string[]]> = [];
    const releasePackages: Array<{ name: string; version: string }> = [];
    const earliest = new Map<string, string>();
    for (let i = 0; i < 12; i++) {
      const name = `@backstage/plugin-generated-${i}`;
      installed.push([name, ['9.9.9']]);
      releasePackages.push({ name, version: '9.9.0' });
      if (i === 0) {
        // No entry for the first one: locally linked, or newer than the newest
        // release, either way not in the manifests that were scanned.
        continue;
      }
      earliest.set(`${name}@9.9.9`, '1.50.0');
    }

    const map = buildReleaseMap({
      releaseVersion: '1.48.0',
      manifest: { packages: releasePackages },
      installed,
    });

    const lines = formatProvenance(
      applyProvenance(map, earliest),
      releaseWindow(),
      {
        limit: 5,
      },
    );

    expect(lines[1]).toBe(
      '12 package versions come from a later release than 1.48.0:',
    );
    expect(lines[2]).toMatch(
      /@backstage\/plugin-generated-0\s+9\.9\.9\s+from unknown$/,
    );
    expect(lines[3]).toMatch(/from 1\.50\.0$/);
    expect(lines).toContain('  (7 more, see --format json)');
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(80);
    }
  });

  it('hangs a drifting row whose name leaves no room for the columns', () => {
    const longName =
      '@backstage/plugin-catalog-backend-module-scaffolder-entity-model';
    const shortName = '@backstage/core-app-api';
    const map = buildReleaseMap({
      releaseVersion: '1.48.0',
      manifest: {
        packages: [
          { name: longName, version: '0.2.25' },
          { name: shortName, version: '1.15.0' },
        ],
      },
      installed: [
        [longName, ['0.2.26']],
        [shortName, ['1.15.1']],
      ],
    });

    const lines = formatProvenance(
      applyProvenance(
        map,
        new Map([
          [`${longName}@0.2.26`, '1.50.0'],
          [`${shortName}@1.15.1`, '1.50.0'],
        ]),
      ),
      releaseWindow(),
    );

    expect(lines).toContain(`  ${longName}`);

    // The name takes a row of its own, and its tail starts in the same column
    // as the tail of a row whose name did fit, so the block still reads as one
    // table rather than a ragged pair of columns.
    const hung = lines.find(line => line.includes('0.2.26'));
    const named = lines.find(line => line.includes('1.15.1'));
    expect(hung).toContain('from 1.50.0');
    expect(named).toContain('from 1.50.0');
    expect(hung!.indexOf('0.2.26')).toBe(named!.indexOf('1.15.1'));

    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(80);
    }
  });
});

describe('formatWindow', () => {
  it('reports the span it scanned', () => {
    expect(formatWindow(releaseWindow())).toBe(
      'Scanned 2 release manifests, 1.48.0 to 1.50.0.',
    );
  });

  it('says when the newest release could not be determined', () => {
    expect(
      formatWindow(
        releaseWindow({
          manifests: [{ releaseVersion: '1.48.0', packages: [] }],
          newest: undefined,
          missing: ['main'],
          complete: false,
        }),
      ),
    ).toBe(
      'Scanned 1 release manifest; the newest release could not be determined.',
    );
  });

  it('says how much of the window is missing or was not reached', () => {
    expect(
      formatWindow(releaseWindow({ missing: ['1.49.0'], complete: false })),
    ).toBe('Scanned 2 release manifests, 1.48.0 to 1.50.0 (1 unavailable).');
    expect(
      formatWindow(releaseWindow({ truncated: true, complete: false })),
    ).toBe('Scanned 2 release manifests, 1.48.0 to 1.50.0 (stopped early).');
  });
});
