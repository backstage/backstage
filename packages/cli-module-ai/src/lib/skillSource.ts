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

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isError } from '@backstage/errors';
import { errorMessage } from './errorMessage';

/** Where and how to fetch one skill with `skills add`. */
export interface SkillSource {
  /** Repository URL without a ref, for display. */
  repoUrl: string;
  ref: string;
  /**
   * The skill's own tree URL, passed to `skills add` as-is. `skills` installs
   * exactly the skill in the directory this points at.
   */
  installUrl: string;
  /**
   * Set for GitHub Enterprise hosts. `skills` only recognizes tree URLs on a
   * host other than github.com when `GH_HOST` is set to that host.
   */
  ghHost?: string;
  /**
   * Set for local sources: the real path of the skill directory. For these,
   * `repoUrl` and `installUrl` are the same path and `ref` is empty.
   */
  localPath?: string;
}

/** Reads the file system for `file:` sources, injectable to keep selection pure. */
export interface LocalSkillProbe {
  /**
   * The real path, or undefined when the path does not exist. Throws when it
   * cannot be read, for example without permission.
   */
  realpath(path: string): string | undefined;
  isDirectory(path: string): boolean;
  hasSkillMd(directory: string): boolean;
}

export const nodeLocalSkillProbe: LocalSkillProbe = {
  realpath: p => {
    try {
      return fs.realpathSync(p);
    } catch (error) {
      if (
        isError(error) &&
        (error.code === 'ENOENT' || error.code === 'ENOTDIR')
      ) {
        return undefined;
      }
      throw error;
    }
  },
  isDirectory: p => {
    try {
      return fs.statSync(p).isDirectory();
    } catch {
      return false;
    }
  },
  hasSkillMd: p => {
    try {
      return fs.statSync(path.join(p, 'SKILL.md')).isFile();
    } catch {
      return false;
    }
  },
};

/** Which kind of server a host is, as far as the tree URL form goes. */
export type HostKind = 'github' | 'gitlab';

/**
 * Tells the kind of a host, or undefined when it is not known. The host
 * includes its port, if it has one, the way integration hosts do.
 */
export type HostKindResolver = (host: string) => HostKind | undefined;

/** The bare host name in `GH_HOST`, read the way `skills` reads it. */
export function gitHubHostFromEnv(
  value: string | undefined = process.env.GH_HOST,
): string | undefined {
  const host = value?.trim();
  if (!host) return undefined;
  try {
    const url = new URL(`https://${host}`);
    if (
      url.username ||
      url.password ||
      url.port ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    ) {
      return undefined;
    }
    return url.hostname;
  } catch {
    return undefined;
  }
}

/**
 * Creates a resolver from what is known about hosts. github.com and the host
 * in `GH_HOST` are always GitHub, because `skills` reads tree URLs on those
 * as GitHub URLs. gitlab.com is always GitLab. Other hosts are known from the
 * given integration hosts, and a host that is listed as both is not known.
 */
export function createHostKindResolver(
  options: {
    gitHubHosts?: string[];
    gitLabHosts?: string[];
    ghHost?: string;
  } = {},
): HostKindResolver {
  const lower = (hosts: (string | undefined)[] = []) =>
    new Set(hosts.flatMap(host => (host ? [host.toLowerCase()] : [])));
  const gitHub = lower(['github.com', options.ghHost]);
  const configuredGitHub = lower(options.gitHubHosts);
  const configuredGitLab = lower([
    'gitlab.com',
    ...(options.gitLabHosts ?? []),
  ]);
  return hostWithPort => {
    const host = hostWithPort.toLowerCase();
    if (gitHub.has(host)) return 'github';
    const isGitHub = configuredGitHub.has(host);
    const isGitLab = configuredGitLab.has(host);
    if (isGitHub === isGitLab) return undefined;
    return isGitHub ? 'github' : 'gitlab';
  };
}

export interface ParseSkillSourceOptions {
  /** Whether `file:` locations may be used. They are off by default. */
  allowFileSources?: boolean;
  probe?: LocalSkillProbe;
  /**
   * Tells GitHub and GitLab hosts apart. Defaults to the hosts that are
   * always known, see {@link createHostKindResolver}.
   */
  hostKind?: HostKindResolver;
  /**
   * Explains why the kind of hosts may be missing, such as a configuration
   * file that could not be read. Added to the reason for a URL that cannot be
   * read either way.
   */
  hostKindNote?: string;
}

export type SkillSourceResult =
  | { ok: true; source: SkillSource }
  | { ok: false; reason: string };

const fail = (reason: string): SkillSourceResult => ({ ok: false, reason });

/** The parts of a tree URL path. */
export interface TreeUrlPath {
  repoSegments: string[];
  /** Whether the URL has the GitLab `/-/tree/` form. */
  dashed: boolean;
  afterTree: string[];
}

/**
 * Splits the path segments of a tree URL into the repository path and the
 * segments after `tree`. GitLab URLs have a `/-/tree/` marker, and the
 * repository path of those can have any depth and contain a segment named
 * `tree`. GitHub repositories are the first two segments, which can also be
 * named `tree`, and a `/-/tree/` further into the path of a GitHub skill is
 * not a marker. When the kind of host is not known and the path can be read
 * in both ways, `'ambiguous'` is returned.
 */
export function splitTreeUrlPath(
  segments: string[],
  kind: HostKind | undefined,
): TreeUrlPath | 'ambiguous' | undefined {
  const marker =
    kind === 'github'
      ? -1
      : segments.findIndex(
          (s, i) => i >= 3 && s === 'tree' && segments[i - 1] === '-',
        );
  const gitHubForm = kind !== 'gitlab' && segments[2] === 'tree';
  if (marker >= 0 && gitHubForm) {
    return 'ambiguous';
  }
  if (marker >= 0) {
    return {
      repoSegments: segments.slice(0, marker - 1),
      dashed: true,
      afterTree: segments.slice(marker + 1),
    };
  }
  if (gitHubForm) {
    return {
      repoSegments: segments.slice(0, 2),
      dashed: false,
      afterTree: segments.slice(3),
    };
  }
  return undefined;
}

/**
 * Splits the path of a tree URL that was planned for `skills add`. Tree URLs
 * of GitHub Enterprise hosts are planned with `GH_HOST` set to the host, so a
 * URL on another host that can be read in both ways is a GitLab URL.
 */
export function splitPlannedTreeUrlPath(
  hostname: string,
  segments: string[],
  ghHost: string | undefined,
): TreeUrlPath | undefined {
  const kind = createHostKindResolver({
    ghHost: ghHost ?? gitHubHostFromEnv(),
  })(hostname);
  const split = splitTreeUrlPath(
    segments,
    kind === 'github' ? 'github' : undefined,
  );
  if (split !== 'ambiguous') return split;
  const gitLab = splitTreeUrlPath(segments, 'gitlab');
  return gitLab === 'ambiguous' ? undefined : gitLab;
}

/** Splits a planned install URL without URL-encoding its path. */
export function splitInstallUrl(installUrl: string, ghHost?: string) {
  let url: URL;
  try {
    url = new URL(installUrl);
  } catch {
    return undefined;
  }
  const prefix = installUrl.match(/^https?:\/\/[^/?#]+/)?.[0] ?? '';
  const segments = installUrl
    .slice(prefix.length)
    .split(/[?#]/)[0]
    .split('/')
    .filter(Boolean);
  const split = splitPlannedTreeUrlPath(url.hostname, segments, ghHost);
  const [ref, ...skillSegments] = split?.afterTree ?? [];
  if (
    !split ||
    !ref ||
    !skillSegments.length ||
    skillSegments.some(segment => segment === '.' || segment === '..')
  ) {
    return undefined;
  }
  return {
    origin: url.origin,
    hostname: url.hostname,
    segments: split.repoSegments,
    /** Whether the URL has the GitLab `/-/tree/` form. */
    dashed: split.dashed,
    ref,
    skillDir: skillSegments.join('/'),
  };
}

function safeDecode(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

function parseFileSource(
  location: string,
  options: ParseSkillSourceOptions,
): SkillSourceResult {
  if (!options.allowFileSources) {
    return fail('file sources are disabled; pass --allow-file-sources');
  }
  const probe = options.probe ?? nodeLocalSkillProbe;
  let filePath = location.slice('file:'.length);
  if (filePath.startsWith('//')) {
    try {
      const url = new URL(location);
      if (url.host) {
        return fail('file URLs with a host are not supported');
      }
      filePath = fileURLToPath(url);
    } catch {
      return fail('source location is not a valid file URL');
    }
  } else {
    // Decode like the URL form does, so that both forms read the same path.
    try {
      filePath = decodeURIComponent(filePath);
    } catch {
      return fail('source location is not a valid file path');
    }
  }
  if (!path.isAbsolute(filePath)) {
    return fail('file sources must be absolute paths');
  }
  let real: string | undefined;
  try {
    real = probe.realpath(filePath);
  } catch (error) {
    return fail(`the path ${filePath} cannot be read: ${errorMessage(error)}`);
  }
  if (!real) {
    return fail(`the directory ${path.resolve(filePath)} does not exist`);
  }
  if (!probe.isDirectory(real)) {
    return fail(`${real} is not a directory`);
  }
  if (!probe.hasSkillMd(real)) {
    return fail(`${real} does not contain SKILL.md directly`);
  }
  return {
    ok: true,
    source: { repoUrl: real, ref: '', installUrl: real, localPath: real },
  };
}

/**
 * Parses a `backstage.io/source-location` annotation value of the form
 * `url:<git tree URL>` that points at a skill directory.
 */
export function parseSkillSource(
  location: string | undefined,
  options: ParseSkillSourceOptions = {},
): SkillSourceResult {
  if (!location) {
    return fail('missing the backstage.io/source-location annotation');
  }
  if (location.startsWith('file:')) {
    return parseFileSource(location, options);
  }
  if (!location.startsWith('url:')) {
    return fail('source location must start with "url:" or "file:"');
  }
  let url: URL;
  try {
    url = new URL(location.slice('url:'.length));
  } catch {
    return fail('source location is not a valid URL');
  }
  if (url.protocol !== 'https:') {
    return fail('source location must be an https URL');
  }

  const segments = url.pathname.split('/').filter(Boolean);
  const kind = (options.hostKind ?? createHostKindResolver())(url.host);
  const split = splitTreeUrlPath(segments, kind);
  if (split === 'ambiguous') {
    return fail(
      `the URL can be read as a GitHub Enterprise or a GitLab tree URL, and the kind of the host "${
        url.hostname
      }" is not known; add the host to the github or gitlab integrations in your app-config.yaml, or set GH_HOST for a GitHub Enterprise host${
        options.hostKindNote ? ` (${options.hostKindNote})` : ''
      }`,
    );
  }
  if (!split) {
    if (kind === 'gitlab' && segments[2] === 'tree') {
      return fail(
        `"${url.hostname}" is a GitLab host, so the source location must use the "/-/tree/" form`,
      );
    }
    return fail(
      segments.some((s, i) => i >= 3 && s === 'tree')
        ? 'tree URLs without "/-/" must have exactly an owner/repo path before "/tree/"; skills would install a different repository'
        : 'source location is not a tree URL (expected .../tree/<ref>/<path to skill directory>)',
    );
  }
  const { repoSegments, dashed } = split;
  const [rawRef, ...pathSegments] = split.afterTree;
  if (!rawRef || pathSegments.length === 0) {
    return fail(
      'source location points at the repository root; it must point at a skill directory',
    );
  }
  const [decodedRef, ...decodedPath] = [rawRef, ...pathSegments].map(
    safeDecode,
  );
  if (decodedPath.includes(undefined) || decodedRef === undefined) {
    return fail('source location is not a valid URL encoding');
  }
  const ref = decodedRef;
  const pathParts = decodedPath as string[];
  const last = pathParts[pathParts.length - 1];
  if (/\.md$/i.test(last)) {
    return fail(
      `source location points at a file ("${last}"); it must point at the directory containing SKILL.md`,
    );
  }
  if (ref.includes('/')) {
    return fail(
      `the ref "${ref}" contains "/", which skills cannot parse from a tree URL`,
    );
  }
  // Each segment is checked on its own once decoded, so that an encoded
  // separator or dot segment cannot move the path to another directory.
  const badSegment = [ref, ...pathParts].find(
    part =>
      part === '' ||
      part === '.' ||
      part === '..' ||
      part.includes('\0') ||
      /[/\\\r\n\u2028\u2029]/.test(part),
  );
  if (badSegment !== undefined) {
    return fail(
      `the source location has the segment ${JSON.stringify(
        badSegment,
      )}, which is not a valid ref or path segment`,
    );
  }
  const skillPath = pathParts.join('/');
  for (const [label, value] of [
    ['ref', ref],
    ['path', skillPath],
  ]) {
    const forbidden = value.match(/[#?\\]/);
    if (forbidden) {
      return fail(
        `the ${label} "${value}" contains "${forbidden[0]}", which skills cannot handle in a tree URL`,
      );
    }
  }
  const isEnterprise = !dashed && url.hostname !== 'github.com';
  if (isEnterprise && url.port) {
    return fail(
      `the host "${url.host}" has a port, which skills does not support for GitHub Enterprise`,
    );
  }
  if (isEnterprise) {
    // skills percent-encodes the ref and path again for Enterprise hosts, so
    // a character that needs encoding, such as a space, would be sent as `%20`
    // doubled and point at a path that does not exist.
    for (const [label, value] of [
      ['ref', ref],
      ['path', skillPath],
    ]) {
      if (encodeURI(value) !== value) {
        return fail(
          `the ${label} "${value}" contains characters that need URL encoding, which skills cannot handle for GitHub Enterprise`,
        );
      }
    }
  }

  // skills does not URL-decode the ref or the path it receives.
  const repoUrl = `${url.origin}/${repoSegments.join('/')}`;
  const installUrl = `${repoUrl}${dashed ? '/-' : ''}/tree/${ref}/${skillPath}`;
  // skills looks for "github.com/<owner>/<repo>" anywhere in a URL before it
  // tries any other form, so on a host that is not exactly github.com, such a
  // URL would install from GitHub. It handles URLs on the GH_HOST host first,
  // so for a GitHub Enterprise host only the host and repository count.
  const readAsGitHub = isEnterprise
    ? `${url.hostname}/${repoSegments.join('/')}`
    : installUrl;
  if (
    url.hostname !== 'github.com' &&
    /github\.com\/[^/]+\/[^/]+/i.test(readAsGitHub)
  ) {
    return fail(
      'the URL contains "github.com/<owner>/<repo>", which skills would read as a GitHub repository instead of the repository on this host',
    );
  }
  // skills reads a gitlab.com URL with "/-/raw/" or "/-/archive/" as a
  // download instead of a tree.
  if (
    url.hostname === 'gitlab.com' &&
    /\/-\/(raw|archive)\//.test(installUrl)
  ) {
    return fail(
      'the URL contains "/-/raw/" or "/-/archive/", which skills would read as a download instead of a GitLab tree',
    );
  }
  return {
    ok: true,
    source: {
      repoUrl,
      ref,
      installUrl,
      ...(isEnterprise ? { ghHost: url.hostname } : {}),
    },
  };
}
