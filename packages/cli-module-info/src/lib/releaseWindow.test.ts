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

import type { ReleaseManifest } from '@backstage/release-manifests';
import {
  fetchReleaseWindow,
  findEarliestReleases,
  MAX_PATCHES_PER_LINE,
  type ReleaseManifestFetch,
} from './releaseWindow';

const packageJson = (name: string, version: string) => ({
  name: `@backstage/${name}`,
  version,
});

const manifest = (
  releaseVersion: string,
  packages: Array<{ name: string; version: string }>,
): ReleaseManifest => ({ releaseVersion, packages });

const anchor = manifest('1.48.0', [
  packageJson('a', '1.0.0'),
  packageJson('b', '2.0.0'),
]);

const fixtures: Record<string, ReleaseManifest> = {
  '1.48.0': anchor,
  '1.48.1': manifest('1.48.1', [packageJson('a', '1.0.1')]),
  '1.48.2': manifest('1.48.2', [packageJson('a', '1.0.2')]),
  '1.48.3': manifest('1.48.3', [packageJson('a', '1.0.3')]),
  '1.48.4': manifest('1.48.4', [packageJson('a', '1.0.4')]),
  // `1.48.5` was never published, which is a hole rather than the end of the
  // line: the same shape as the real 1.45.4.
  '1.48.6': manifest('1.48.6', [packageJson('f', '0.1.0')]),
  '1.49.0': manifest('1.49.0', [
    packageJson('a', '1.1.0'),
    packageJson('b', '2.0.0'),
    packageJson('c', '0.1.0'),
  ]),
  '1.49.0-next.2': manifest('1.49.0-next.2', [
    packageJson('a', '1.1.0'),
    packageJson('b', '2.0.0'),
  ]),
  '1.49.1': manifest('1.49.1', [
    packageJson('a', '1.1.1'),
    packageJson('c', '0.1.0'),
    packageJson('e', '0.5.0'),
  ]),
  '1.50.0': manifest('1.50.0', [
    packageJson('a', '1.2.0'),
    packageJson('b', '2.1.0'),
    packageJson('c', '0.1.0'),
    packageJson('e', '0.5.0'),
  ]),
};

const notFound = (url: string) => ({
  ok: false,
  status: 404,
  url,
  json: async () => {
    throw new Error('not found');
  },
  text: async () => '',
});

const found = (url: string, body: ReleaseManifest) => ({
  ok: true,
  status: 200,
  url,
  json: async () => body,
  text: async () => '',
});

type FetchOptions = {
  newest?: string;
  /** Release versions that answer 404. */
  missing?: string[];
};

/**
 * Serves the release manifests from the fixture map and records every request,
 * so a test can assert which releases were asked for and not only the answer.
 */
function createFetch({ newest = '1.50.0', missing = [] }: FetchOptions = {}) {
  const requests: string[] = [];

  const fetchFn: ReleaseManifestFetch = async url => {
    requests.push(url);

    const release = /\/v1\/releases\/([^/]+)\/manifest\.json$/.exec(url);
    if (release) {
      const version = decodeURIComponent(release[1]);
      const body = fixtures[version];
      return body && !missing.includes(version)
        ? found(url, body)
        : notFound(url);
    }

    if (/\/v1\/tags\/main\/manifest\.json$/.test(url)) {
      const body = fixtures[newest];
      return body ? found(url, body) : notFound(url);
    }

    return notFound(url);
  };

  return { fetchFn, requests };
}

/** The release versions requested from `/v1/releases`, in request order. */
function requestedReleases(requests: string[]): string[] {
  return requests
    .map(url => /\/v1\/releases\/([^/]+)\//.exec(url)?.[1])
    .filter((version): version is string => Boolean(version))
    .map(version => decodeURIComponent(version));
}

describe('fetchReleaseWindow', () => {
  it('starts at the release in backstage.json and runs to the newest release', async () => {
    const { fetchFn, requests } = createFetch();

    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    expect(window.manifests.map(m => m.releaseVersion)).toEqual([
      '1.48.0',
      '1.49.0',
      '1.50.0',
    ]);
    expect(window.newest).toBe('1.50.0');
    expect(window.complete).toBe(true);
    expect(window.truncated).toBe(false);
    expect(window.missing).toEqual([]);
    // The newest release comes from the `main` tag rather than from walking
    // `.0` releases until one 404s.
    expect(requests[0]).toContain('/v1/tags/main/manifest.json');
    expect(requestedReleases(requests)).toEqual(['1.49.0', '1.50.0']);
  });

  it('needs no interim lines when the app is already on the newest release', async () => {
    const { fetchFn, requests } = createFetch({ newest: '1.48.0' });

    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    expect(window.manifests.map(m => m.releaseVersion)).toEqual(['1.48.0']);
    expect(window.complete).toBe(true);
    expect(requestedReleases(requests)).toEqual([]);
  });

  it('reports an unknown newest release rather than guessing a window', async () => {
    const { fetchFn } = createFetch();

    const window = await fetchReleaseWindow({
      anchor,
      fetch: async (url, options) =>
        url.includes('/v1/tags/') ? notFound(url) : fetchFn(url, options),
    });

    expect(window.manifests.map(m => m.releaseVersion)).toEqual(['1.48.0']);
    expect(window.newest).toBeUndefined();
    expect(window.complete).toBe(false);
    expect(window.missing).toEqual(['main']);
  });

  it('keeps the lines that answered when one of them does not exist', async () => {
    const { fetchFn } = createFetch({ missing: ['1.49.0'] });

    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    expect(window.manifests.map(m => m.releaseVersion)).toEqual([
      '1.48.0',
      '1.50.0',
    ]);
    expect(window.missing).toEqual(['1.49.0']);
    expect(window.complete).toBe(false);
  });

  it('stops at the line cap and says the scan was cut short', async () => {
    const { fetchFn, requests } = createFetch();

    const window = await fetchReleaseWindow({
      anchor: manifest('1.40.0', [packageJson('a', '0.1.0')]),
      maxLines: 3,
      fetch: fetchFn,
    });

    expect(requestedReleases(requests)).toEqual(['1.41.0', '1.42.0']);
    expect(window.truncated).toBe(true);
    expect(window.complete).toBe(false);
  });

  it('fetches the stable release of a prerelease anchor line', async () => {
    const { fetchFn, requests } = createFetch();

    const window = await fetchReleaseWindow({
      anchor: fixtures['1.49.0-next.2'],
      fetch: fetchFn,
    });

    // The lines below start at 1.50.0, so without an explicit request for the
    // stable release of the anchor's own line nothing would ever ask for 1.49.0.
    expect(requestedReleases(requests)).toEqual(['1.49.0', '1.50.0']);
    // A prerelease sorts before the release it leads to, so the anchor stays
    // first and the stable release follows it.
    expect(window.manifests.map(m => m.releaseVersion)).toEqual([
      '1.49.0-next.2',
      '1.49.0',
      '1.50.0',
    ]);
  });

  it('counts the stable line of a prerelease anchor against the line cap', async () => {
    const { fetchFn, requests } = createFetch();

    const window = await fetchReleaseWindow({
      anchor: fixtures['1.49.0-next.2'],
      maxLines: 1,
      fetch: fetchFn,
    });

    // The one line allowed is the anchor's own stable release, and the line
    // after it is what the cap cuts.
    expect(requestedReleases(requests)).toEqual(['1.49.0']);
    expect(window.truncated).toBe(true);
  });

  it('includes the newest release when it is the stable release of the anchor line', async () => {
    const { fetchFn, requests } = createFetch({ newest: '1.49.0' });

    const window = await fetchReleaseWindow({
      anchor: fixtures['1.49.0-next.2'],
      fetch: fetchFn,
    });

    // The main tag answered with exactly this release, so it joins the window
    // without a second request for a manifest already in hand.
    expect(requestedReleases(requests)).toEqual([]);
    expect(window.manifests.map(m => m.releaseVersion)).toEqual([
      '1.49.0-next.2',
      '1.49.0',
    ]);
    expect(window.complete).toBe(true);
  });
});

describe('findEarliestReleases', () => {
  const installed = new Set([
    '@backstage/a@1.0.0',
    '@backstage/a@1.1.0',
    '@backstage/a@1.1.1',
    '@backstage/a@1.2.0',
    '@backstage/b@2.0.0',
    '@backstage/b@2.1.0',
    '@backstage/c@0.1.0',
  ]);

  it('maps every version to the first release that contains it', async () => {
    const { fetchFn } = createFetch();
    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    const { earliest, unavailable } = await findEarliestReleases(
      window,
      installed,
      { fetch: fetchFn },
    );

    expect(Object.fromEntries(earliest)).toEqual({
      // Answered by the line boundaries.
      '@backstage/a@1.0.0': '1.48.0',
      '@backstage/a@1.1.0': '1.49.0',
      '@backstage/a@1.2.0': '1.50.0',
      '@backstage/b@2.0.0': '1.48.0',
      '@backstage/b@2.1.0': '1.50.0',
      '@backstage/c@0.1.0': '1.49.0',
      // Introduced mid-line, so only the patch probe can place it.
      '@backstage/a@1.1.1': '1.49.1',
    });
    expect(unavailable).toEqual([]);
  });

  it('keeps the patch release that introduced a version the next line still ships', async () => {
    const { fetchFn } = createFetch();
    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    // 1.50.0 ships the same version, so recording the next line before probing
    // the line's own patches would blame 1.50.0 for a version from 1.49.1.
    const { earliest } = await findEarliestReleases(
      window,
      new Set(['@backstage/e@0.5.0']),
      { fetch: fetchFn },
    );

    expect(earliest.get('@backstage/e@0.5.0')).toBe('1.49.1');
  });

  it('stops probing as soon as every version has a release', async () => {
    const { fetchFn, requests } = createFetch();
    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    await findEarliestReleases(window, new Set(['@backstage/a@1.0.3']), {
      fetch: fetchFn,
    });

    // The version is placed by 1.48.3, so the rest of the anchor line is never
    // asked for, and neither is the next line.
    expect(requestedReleases(requests)).toEqual([
      '1.49.0',
      '1.50.0',
      '1.48.1',
      '1.48.2',
      '1.48.3',
    ]);
  });

  it('walks over a hole in a release line', async () => {
    const { fetchFn, requests } = createFetch();
    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    // 1.48.5 does not exist and 1.48.6 does, so ending the line at the first
    // missing patch would leave this version to 1.49.0.
    const { earliest } = await findEarliestReleases(
      window,
      new Set(['@backstage/f@0.1.0']),
      { fetch: fetchFn },
    );

    expect(earliest.get('@backstage/f@0.1.0')).toBe('1.48.6');
    expect(requestedReleases(requests)).toContain('1.48.5');
    expect(requestedReleases(requests)).toContain('1.48.6');
  });

  it('ends a line after two consecutive missing patch releases', async () => {
    const { fetchFn, requests } = createFetch();
    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    // The package never matches, so the probe runs to the end of the line:
    // 1.48.5 is the hole, 1.48.7 and 1.48.8 are the two misses that end it.
    await findEarliestReleases(
      window,
      new Set(['@backstage/unmatched@9.9.9']),
      { fetch: fetchFn },
    );

    const anchorLine = requestedReleases(requests).filter(version =>
      version.startsWith('1.48.'),
    );
    expect(anchorLine).toContain('1.48.6');
    expect(anchorLine).toContain('1.48.7');
    expect(anchorLine).toContain('1.48.8');
    expect(anchorLine).not.toContain('1.48.9');
  });

  it('probes the anchor line from the patch after the anchor, not from .1', async () => {
    const { fetchFn, requests } = createFetch();
    const window = await fetchReleaseWindow({
      anchor: fixtures['1.48.3'],
      fetch: fetchFn,
    });

    await findEarliestReleases(window, new Set(['@backstage/a@1.0.4']), {
      fetch: fetchFn,
    });

    // An anchor of 1.48.3 means the probe starts at 1.48.4; anything at or
    // before the anchor either matched already or predates it.
    expect(requestedReleases(requests)).toContain('1.48.4');
    expect(requestedReleases(requests)).not.toContain('1.48.1');
  });

  it('places a version from the stable release of a prerelease anchor line', async () => {
    const { fetchFn } = createFetch();
    const window = await fetchReleaseWindow({
      anchor: fixtures['1.49.0-next.2'],
      fetch: fetchFn,
    });

    const { earliest } = await findEarliestReleases(
      window,
      new Set(['@backstage/c@0.1.0']),
      { fetch: fetchFn },
    );

    // 1.50.0 ships the same version, so a window without 1.49.0 would blame the
    // wrong release.
    expect(earliest.get('@backstage/c@0.1.0')).toBe('1.49.0');
  });

  it('leaves a version it cannot find anywhere out of the map', async () => {
    const { fetchFn } = createFetch();
    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    const { earliest } = await findEarliestReleases(
      window,
      new Set(['@backstage/local-link@9.9.9']),
      { fetch: fetchFn },
    );

    expect(earliest.size).toBe(0);
  });

  it('reports a patch release it could not fetch instead of calling it the end of the line', async () => {
    const { fetchFn, requests } = createFetch();
    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    // 1.49.2 answers with a server error rather than not existing.
    const failing: ReleaseManifestFetch = async (url, options) => {
      const release = /\/v1\/releases\/([^/]+)\/manifest\.json$/.exec(url);
      if (release && decodeURIComponent(release[1]) === '1.49.2') {
        return {
          ok: false,
          status: 500,
          url,
          json: async () => ({}),
          text: async () => '',
        } as Awaited<ReturnType<ReleaseManifestFetch>>;
      }
      return fetchFn(url, options);
    };

    const { earliest, unavailable } = await findEarliestReleases(
      window,
      new Set(['@backstage/never@1.0.0']),
      { fetch: failing },
    );

    expect(unavailable).toEqual(['1.49.2']);
    // The scan stops there rather than walking the next line on a broken host.
    expect(requestedReleases(requests)).not.toContain('1.50.1');
    expect(earliest.size).toBe(0);
  });

  it('stops probing a line at the patch guard when every patch answers', async () => {
    const { fetchFn } = createFetch();
    const window = await fetchReleaseWindow({ anchor, fetch: fetchFn });

    // Nothing ever matches, so every line is probed until the guard stops it.
    const probes: string[] = [];
    const alwaysAnswers: ReleaseManifestFetch = async (url, options) => {
      probes.push(url);
      const release = /\/v1\/releases\/([^/]+)\/manifest\.json$/.exec(url);
      return release
        ? found(url, manifest(decodeURIComponent(release[1]), []))
        : fetchFn(url, options);
    };

    await findEarliestReleases(window, new Set(['@backstage/never@1.0.0']), {
      fetch: alwaysAnswers,
    });

    const anchorLineProbes = requestedReleases(probes).filter(version =>
      version.startsWith('1.48.'),
    );
    expect(anchorLineProbes).toHaveLength(MAX_PATCHES_PER_LINE);
  });
});
