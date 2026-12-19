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

import type { CliCommandContext } from '@backstage/cli-node';

const mockCliFlags: {
  include: string[];
  format: string;
  releaseMap: boolean;
} = { include: [], format: 'text', releaseMap: false };

const mockListTargetPackages = jest.fn();
const mockLoadLockfile = jest.fn();
const mockGetManifestByVersion = jest.fn();
const mockGetManifestByReleaseLine = jest.fn();
const mockReadJson = jest.fn();
const mockReadJSON = jest.fn();
const mockExistsSync = jest.fn();
const mockRunOutput = jest.fn();

jest.mock('cleye', () => ({
  cli: jest.fn(() => ({ flags: mockCliFlags })),
}));
jest.mock('@backstage/cli-common', () => ({
  runOutput: (...args: unknown[]) => mockRunOutput(...args),
  targetPaths: {
    rootDir: '/repo',
    resolveRoot: (name: string) => `/repo/${name}`,
  },
  findOwnPaths: () => ({ resolve: () => '/elsewhere/no-src-here' }),
}));
jest.mock('@backstage/cli-node', () => ({
  Lockfile: { load: (...args: unknown[]) => mockLoadLockfile(...args) },
  PackageGraph: {
    listTargetPackages: () => mockListTargetPackages(),
  },
}));
jest.mock('@backstage/release-manifests', () => ({
  getManifestByVersion: (...args: unknown[]) =>
    mockGetManifestByVersion(...args),
  getManifestByReleaseLine: (...args: unknown[]) =>
    mockGetManifestByReleaseLine(...args),
}));
jest.mock('fs-extra', () => ({
  existsSync: (...args: unknown[]) => mockExistsSync(...args),
  readJSON: (...args: unknown[]) => mockReadJSON(...args),
  readJson: (...args: unknown[]) => mockReadJson(...args),
}));

import { cli } from 'cleye';
import infoCommand from './info';

const manifest = {
  releaseVersion: '1.48.0',
  packages: [
    { name: '@backstage/core-app-api', version: '1.19.5' },
    { name: '@backstage/plugin-catalog', version: '1.24.1' },
  ],
};

/** The anchor's own line, then the two lines the scan walks to. */
const manifestsByVersion: Record<string, typeof manifest> = {
  '1.48.0': manifest,
  '1.49.0': {
    releaseVersion: '1.49.0',
    packages: [
      { name: '@backstage/core-app-api', version: '1.20.0' },
      { name: '@backstage/plugin-catalog', version: '1.24.1' },
    ],
  },
  '1.50.0': {
    releaseVersion: '1.50.0',
    packages: [
      { name: '@backstage/core-app-api', version: '1.20.7' },
      { name: '@backstage/plugin-catalog', version: '1.24.1' },
    ],
  },
};

const baseLockfile: Record<string, string[]> = {
  '@backstage/core-app-api': ['1.20.7'],
  '@backstage/plugin-catalog': ['1.24.1'],
  '@backstage/ui': ['0.9.0'],
};

let lockfile: Record<string, string[]> = { ...baseLockfile };

const context = {
  args: [],
  info: { name: 'info', description: 'Show helpful information' },
} as unknown as CliCommandContext;

/**
 * The command body is wrapped in a `new Promise(async () => { ... })` that never
 * settles, so awaiting it would hang. Everything it touches is mocked and
 * resolves immediately, so flushing the event loop is enough to reach the end.
 */
async function settle() {
  for (let i = 0; i < 20; i++) {
    await new Promise(resolve => setImmediate(resolve));
  }
}

describe('info command', () => {
  let stdout: string;
  let stdoutSpy: jest.SpiedFunction<typeof process.stdout.write>;
  let logSpy: jest.SpiedFunction<typeof console.log>;
  let warnSpy: jest.SpiedFunction<typeof console.warn>;

  async function run() {
    infoCommand(context);
    await settle();
  }

  function textOutput() {
    return [...logSpy.mock.calls.map(call => call.join(' ')), stdout].join(
      '\n',
    );
  }

  function jsonOutput() {
    return JSON.parse(stdout);
  }

  beforeEach(() => {
    jest.clearAllMocks();
    stdout = '';
    delete process.env.BACKSTAGE_MANIFEST_FILE;
    delete process.env.BACKSTAGE_VERSIONS_BASE_URL;

    mockCliFlags.include = [];
    mockCliFlags.format = 'text';
    mockCliFlags.releaseMap = false;
    lockfile = { ...baseLockfile };

    stdoutSpy = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation((chunk: any) => {
        stdout += String(chunk);
        return true;
      });
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    mockRunOutput.mockResolvedValue('4.4.1');
    mockExistsSync.mockImplementation(
      (path: string) => path === '/repo/backstage.json',
    );
    mockReadJSON.mockResolvedValue({ version: '1.48.0' });
    mockListTargetPackages.mockResolvedValue([]);
    mockGetManifestByVersion.mockImplementation(
      async ({ version }: { version: string }) => {
        const found = manifestsByVersion[version];
        if (!found) {
          throw new Error(`No release found for ${version} version`);
        }
        return found;
      },
    );
    mockGetManifestByReleaseLine.mockResolvedValue(
      manifestsByVersion['1.50.0'],
    );
    mockLoadLockfile.mockImplementation(async () => ({
      keys: () => Object.keys(lockfile),
      get: (name: string) => lockfile[name]?.map(version => ({ version })),
    }));
  });

  afterEach(() => {
    stdoutSpy.mockRestore();
    logSpy.mockRestore();
    warnSpy.mockRestore();
    jest.useRealTimers();
  });

  it('declares the flag in camelCase so the CLI offers --release-map', async () => {
    await run();

    const flags = (cli as jest.Mock).mock.calls[0][0].flags;
    expect(Object.keys(flags)).toContain('releaseMap');
    expect(flags.releaseMap.type).toBe(Boolean);
  });

  it('leaves the output untouched when the flag is not passed', async () => {
    await run();
    const text = textOutput();

    expect(text).toContain('Dependencies:');
    expect(text).toContain('@backstage/plugin-catalog');
    expect(text).not.toContain('Release map');
    expect(mockGetManifestByVersion).not.toHaveBeenCalled();
    expect(mockGetManifestByReleaseLine).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('adds the release version and a status symbol to the existing dependency table', async () => {
    mockCliFlags.releaseMap = true;
    await run();
    const text = textOutput();

    expect(text).toContain('Dependencies (compared with 1.48.0):');
    // The version, the version the release ships, and a symbol between them.
    expect(text).toMatch(/@backstage\/core-app-api\s+1\.20\.7\s+>\s+1\.19\.5/);
    expect(text).toMatch(
      /@backstage\/plugin-catalog\s+1\.24\.1\s+=\s+1\.24\.1/,
    );
    // A package the release does not contain gets no symbol and no version.
    expect(text).toMatch(/@backstage\/ui\s+0\.9\.0\s+---/);
    // The summary closes the table rather than opening it.
    const lines = text.split('\n');
    const heading = lines.findIndex(line => line.includes('compared with'));
    const summary = lines.findIndex(line =>
      line.includes('3 packages / 3 versions:'),
    );
    expect(summary).toBeGreaterThan(heading);
    expect(text).not.toContain('Release map');
    expect(text).not.toContain('resolution');
    expect(mockGetManifestByVersion).toHaveBeenCalledWith({
      version: '1.48.0',
      versionsBaseUrl: undefined,
    });
  });

  it('lists a package the comparison does not cover, with the columns left blank', async () => {
    mockCliFlags.releaseMap = true;
    mockCliFlags.include = ['@mycompany/*'];
    lockfile['@mycompany/plugin-catalog'] = ['2.1.0'];
    await run();
    const text = textOutput();
    const lines = text.split('\n');

    // The row is printed because plain info prints it, and it carries no symbol
    // and no release version because no manifest describes it.
    expect(lines).toContainEqual(
      expect.stringMatching(/^ {2}@mycompany\/plugin-catalog\s+2\.1\.0$/),
    );
    // The summary counts the row above it rather than only the compared subset.
    expect(text).toContain(
      '4 packages / 4 versions: 1 match, 1 ahead, 0 behind, 1 not in release, 1 not compared',
    );
  });

  it('names the release a drifting package came from and the window it scanned', async () => {
    mockCliFlags.releaseMap = true;
    await run();
    const lines = textOutput().split('\n');

    // The table still compares against the anchor...
    expect(textOutput()).toMatch(
      /@backstage\/core-app-api\s+1\.20\.7\s+>\s+1\.19\.5/,
    );
    // ...and a block underneath says where the drift came from.
    expect(lines).toContain(
      '1 package version comes from a later release than 1.48.0:',
    );
    expect(lines).toContain('Scanned 3 release manifests, 1.48.0 to 1.50.0.');
    expect(
      lines.find(line => /core-app-api\s+1\.20\.7\s+from/.test(line)),
    ).toMatch(/^ {2}@backstage\/core-app-api\s+1\.20\.7\s+from 1\.50\.0$/);

    const summary = lines.findIndex(line =>
      line.includes('3 packages / 3 versions:'),
    );
    const provenance = lines.indexOf(
      '1 package version comes from a later release than 1.48.0:',
    );
    expect(provenance).toBeGreaterThan(summary);
  });

  it('reports the scan progress on stderr, leaving stdout to the table', async () => {
    mockCliFlags.releaseMap = true;
    await run();

    expect(warnSpy).toHaveBeenCalledWith('Fetching release manifests...');
    expect(stdout).not.toContain('Fetching release manifests');
    expect(textOutput()).not.toContain('Fetching release manifests');
  });

  it('lists every version of a package that resolved at more than one, with a status each', async () => {
    mockCliFlags.releaseMap = true;
    lockfile['@backstage/core-app-api'] = ['1.19.5', '1.20.7'];
    await run();
    const lines = textOutput().split('\n');

    const nameLine = lines.findIndex(line =>
      line.startsWith('  @backstage/core-app-api'),
    );
    // The first version sits beside the name with the release version...
    expect(lines[nameLine]).toMatch(/1\.19\.5\s+=\s+1\.19\.5/);
    // ...and the second underneath, indented, with its own symbol.
    const continuation = lines[nameLine + 1];
    expect(continuation).toMatch(/^\s+1\.20\.7\s+>/);
    expect(continuation).not.toContain('@backstage/core-app-api');
    expect(textOutput()).toContain('3 packages / 4 versions:');
  });

  it('puts the per-entry status and the summary into the JSON output', async () => {
    mockCliFlags.releaseMap = true;
    mockCliFlags.format = 'json';
    await run();
    const output = jsonOutput();

    expect(output.dependencies['@backstage/core-app-api']).toEqual([
      {
        version: '1.20.7',
        releaseStatus: 'ahead',
        releasePackageVersion: '1.19.5',
        fromRelease: '1.50.0',
      },
    ]);
    expect(output.dependencies['@backstage/plugin-catalog']).toEqual([
      {
        version: '1.24.1',
        releaseStatus: 'at',
        releasePackageVersion: '1.24.1',
      },
    ]);
    expect(output.dependencies['@backstage/ui']).toEqual([
      { version: '0.9.0', releaseStatus: 'absent' },
    ]);
    expect(output.releaseMap).toEqual({
      releaseVersion: '1.48.0',
      window: {
        from: '1.48.0',
        to: '1.50.0',
        manifestCount: 3,
        complete: true,
      },
      counts: {
        at: 1,
        ahead: 1,
        behind: 0,
        absent: 1,
        unknown: 0,
        notCompared: 0,
      },
      earliestReleases: { '1.50.0': 1 },
    });
  });

  it('gives a package it did not compare a status in the JSON output', async () => {
    mockCliFlags.releaseMap = true;
    mockCliFlags.format = 'json';
    mockCliFlags.include = ['@mycompany/*'];
    lockfile['@mycompany/plugin-catalog'] = ['2.1.0'];
    await run();
    const output = jsonOutput();

    expect(output.dependencies['@mycompany/plugin-catalog']).toEqual([
      { version: '2.1.0', releaseStatus: 'notCompared' },
    ]);
    expect(output.releaseMap.counts.notCompared).toBe(1);
  });

  it('keeps the existing JSON shape when the flag is not passed', async () => {
    mockCliFlags.format = 'json';
    await run();
    const output = jsonOutput();

    expect(output.dependencies['@backstage/core-app-api']).toEqual([
      { version: '1.20.7' },
    ]);
    expect(output).not.toHaveProperty('releaseMap');
    expect(output).toHaveProperty('local');
  });

  it('still prints the rest of the output when the manifest cannot be fetched', async () => {
    mockCliFlags.releaseMap = true;
    mockGetManifestByVersion.mockRejectedValue(new Error('No release found'));
    await run();
    const text = textOutput();

    expect(text).toContain('Dependencies:');
    expect(text).toContain('@backstage/plugin-catalog');
    expect(text).toContain(
      '(release comparison unavailable, No release found)',
    );
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('No release found'),
    );
  });

  it('reports the map as skipped when backstage.json is missing, without fetching', async () => {
    mockCliFlags.releaseMap = true;
    mockExistsSync.mockReturnValue(false);
    await run();
    const text = textOutput();

    expect(text).toContain(
      '(release comparison skipped, backstage.json does not name a release)',
    );
    expect(mockGetManifestByVersion).not.toHaveBeenCalled();
  });

  it('reads the manifest from BACKSTAGE_MANIFEST_FILE instead of the network', async () => {
    mockCliFlags.releaseMap = true;
    process.env.BACKSTAGE_MANIFEST_FILE = '/fixtures/manifest.json';
    mockReadJson.mockResolvedValue(manifest);
    await run();
    const text = textOutput();

    expect(mockReadJson).toHaveBeenCalledWith('/fixtures/manifest.json');
    expect(mockGetManifestByVersion).not.toHaveBeenCalled();
    // The variable exists to keep the command off the network, so the window
    // scan is skipped rather than fetching the newest release.
    expect(mockGetManifestByReleaseLine).not.toHaveBeenCalled();
    expect(text).toContain('Dependencies (compared with 1.48.0):');
    expect(text).toContain(
      'Scanned 1 release manifest; the newest release could not be determined.',
    );
  });

  it('keeps the anchor comparison when the release window cannot be scanned', async () => {
    mockCliFlags.releaseMap = true;
    mockGetManifestByReleaseLine.mockRejectedValue(new Error('offline'));
    await run();
    const text = textOutput();

    expect(text).toContain('Dependencies (compared with 1.48.0):');
    expect(text).toMatch(/@backstage\/core-app-api\s+1\.20\.7\s+>\s+1\.19\.5/);
    // It is still ahead of the anchor, so it is still listed; only the release it
    // came from is unknown.
    expect(text).toMatch(/@backstage\/core-app-api\s+1\.20\.7\s+from unknown/);
    expect(text).toContain(
      'Scanned 1 release manifest; the newest release could not be determined.',
    );
  });

  it('reports a patch release it could not fetch as unavailable rather than ending the line', async () => {
    mockCliFlags.releaseMap = true;
    const resolve = mockGetManifestByVersion.getMockImplementation()!;
    mockGetManifestByVersion.mockImplementation(
      async (options: { version: string }) => {
        if (options.version === '1.48.1') {
          throw new Error(
            'Unexpected response status 500 when fetching release from https://versions.example.com.',
          );
        }
        return resolve(options);
      },
    );
    await run();
    const text = textOutput();

    // The scan stopped on a real failure rather than treating the 500 as the end
    // of the 1.48 line, so the footer says part of the window is missing...
    expect(text).toContain(
      'Scanned 3 release manifests, 1.48.0 to 1.50.0 (1 unavailable).',
    );
    // ...and the drifting version keeps its comparison but loses its release.
    expect(text).toMatch(/@backstage\/core-app-api\s+1\.20\.7\s+from unknown/);
  });

  it('marks the window incomplete in JSON when a patch release could not be fetched', async () => {
    mockCliFlags.releaseMap = true;
    mockCliFlags.format = 'json';
    const resolve = mockGetManifestByVersion.getMockImplementation()!;
    mockGetManifestByVersion.mockImplementation(
      async (options: { version: string }) => {
        if (options.version === '1.48.1') {
          throw new Error('Unexpected response status 500');
        }
        return resolve(options);
      },
    );
    await run();

    expect(jsonOutput().releaseMap.window).toEqual({
      from: '1.48.0',
      to: '1.50.0',
      manifestCount: 3,
      complete: false,
      missing: ['1.48.1'],
    });
  });

  it('does not scan for versions the anchor comparison already answers', async () => {
    mockCliFlags.releaseMap = true;
    lockfile = {
      '@backstage/core-app-api': ['1.19.5'],
      '@backstage/plugin-catalog': ['1.24.1'],
      // Gone from the release, so no manifest in the window contains it.
      '@backstage/removed-package': ['0.1.0'],
    };
    await run();
    const text = textOutput();

    // Nothing is ahead of the anchor, so there is no version for the scan to
    // place and it must not probe a patch release looking for one. The window
    // itself is still fetched: the anchor and the two lines up to the newest.
    const probed = mockGetManifestByVersion.mock.calls
      .map(([options]) => options.version)
      .filter(version => !['1.48.0', '1.49.0', '1.50.0'].includes(version));
    expect(probed).toEqual([]);
    expect(text).toContain('Scanned 3 release manifests, 1.48.0 to 1.50.0.');
  });

  it('honours BACKSTAGE_VERSIONS_BASE_URL for the release manifest', async () => {
    mockCliFlags.releaseMap = true;
    process.env.BACKSTAGE_VERSIONS_BASE_URL = 'https://mirror.example.com';
    await run();

    expect(mockGetManifestByVersion).toHaveBeenCalledWith({
      version: '1.48.0',
      versionsBaseUrl: 'https://mirror.example.com',
    });
  });
});
