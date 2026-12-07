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
  hasSkillMd: p => fs.existsSync(path.join(p, 'SKILL.md')),
};

export interface ParseSkillSourceOptions {
  /** Whether `file:` locations may be used. They are off by default. */
  allowFileSources?: boolean;
  probe?: LocalSkillProbe;
}

export type SkillSourceResult =
  | { ok: true; source: SkillSource }
  | { ok: false; reason: string };

const fail = (reason: string): SkillSourceResult => ({ ok: false, reason });

/**
 * Splits the path segments of a tree URL into the repository path and the
 * segments after `tree`. GitLab URLs have a `/-/tree/` marker, and the
 * repository path of those can have any depth and contain a segment named
 * `tree`. Everywhere else the repository is the first two segments, which
 * can also be named `tree`. A `/-/tree/` further into the path of a GitHub
 * skill is not a marker, so github.com URLs never use the GitLab form.
 */
export function splitTreeUrlPath(
  hostname: string,
  segments: string[],
):
  | { repoSegments: string[]; dashed: boolean; afterTree: string[] }
  | undefined {
  if (hostname !== 'github.com') {
    const marker = segments.findIndex(
      (s, i) => i >= 3 && s === 'tree' && segments[i - 1] === '-',
    );
    if (marker >= 0) {
      return {
        repoSegments: segments.slice(0, marker - 1),
        dashed: true,
        afterTree: segments.slice(marker + 1),
      };
    }
  }
  if (segments[2] === 'tree') {
    return {
      repoSegments: segments.slice(0, 2),
      dashed: false,
      afterTree: segments.slice(3),
    };
  }
  return undefined;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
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
  const split = splitTreeUrlPath(url.hostname, segments);
  if (!split) {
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
  const last = pathSegments[pathSegments.length - 1];
  if (/\.md$/i.test(last)) {
    return fail(
      `source location points at a file ("${last}"); it must point at the directory containing SKILL.md`,
    );
  }
  const ref = safeDecode(rawRef);
  if (ref.includes('/')) {
    return fail(
      `the ref "${ref}" contains "/", which skills cannot parse from a tree URL`,
    );
  }
  const skillPath = pathSegments.map(safeDecode).join('/');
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
  return {
    ok: true,
    source: {
      repoUrl,
      ref,
      installUrl: `${repoUrl}${dashed ? '/-' : ''}/tree/${ref}/${skillPath}`,
      ...(isEnterprise ? { ghHost: url.hostname } : {}),
    },
  };
}
