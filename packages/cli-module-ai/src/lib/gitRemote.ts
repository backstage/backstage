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

import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import parseGitUrl from 'git-url-parse';
import { escapeControl } from './escape';
import { errorMessage } from './errorMessage';

export type ExecFn = (
  file: string,
  args: string[],
  options?: { cwd?: string; env?: Record<string, string> },
) => Promise<{ stdout: string }>;

const execFileAsync = promisify(execFile);
export const defaultExec: ExecFn = (file, args, options) =>
  execFileAsync(file, args, {
    ...options,
    env: { ...process.env, ...options?.env },
    encoding: 'utf8',
  });

/**
 * Normalizes a git remote URL (ssh, https, with or without `.git`) to the
 * canonical `https://<host>/<full name>` form.
 */
export function repoUrlFromRemote(url: string): string {
  const hint = 'Use --entity to select the component instead.';
  let parsed: ReturnType<typeof parseGitUrl>;
  try {
    parsed = parseGitUrl(url.trim());
  } catch (error) {
    throw new Error(
      `Could not parse git remote "${escapeControl(url)}": ${errorMessage(
        error,
      )}. ${hint}`,
    );
  }
  // Only an HTTP(S) port is a web port; an SSH transport port is not.
  const isWeb = parsed.protocol === 'https' || parsed.protocol === 'http';
  const host =
    isWeb && parsed.port
      ? `${parsed.resource}:${parsed.port}`
      : parsed.resource;
  const fullName = parsed.full_name;
  if (!host || !fullName || !fullName.includes('/')) {
    throw new Error(
      `Could not parse git remote "${escapeControl(url)}". ${hint}`,
    );
  }
  return `https://${host}/${fullName}`;
}

export async function getOriginUrl(
  cwd = process.cwd(),
  exec: ExecFn = defaultExec,
): Promise<string> {
  const hint =
    'Run from inside a git repository with an origin remote, or pass --entity.';
  let stdout: string;
  try {
    ({ stdout } = await exec('git', ['remote', 'get-url', 'origin'], { cwd }));
  } catch (error) {
    throw new Error(
      `Could not read the "origin" git remote (${escapeControl(
        errorMessage(error),
      )}). ${hint}`,
    );
  }
  const url = stdout.trim();
  if (!url) {
    throw new Error(`The "origin" git remote is empty. ${hint}`);
  }
  return url;
}

/**
 * Finds the top-level directory of the git repository around the current
 * directory, or undefined when not inside one.
 */
export async function getRepoRoot(
  cwd = process.cwd(),
  exec: ExecFn = defaultExec,
): Promise<string | undefined> {
  try {
    const { stdout } = await exec('git', ['rev-parse', '--show-toplevel'], {
      cwd,
    });
    return stdout.trim() || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Finds the root of the main checkout of the current repository. This is the
 * repository root, except in a linked worktree, where it is the root of the
 * checkout that the worktree was created from.
 */
export async function getMainCheckoutRoot(
  cwd = process.cwd(),
  exec: ExecFn = defaultExec,
): Promise<string | undefined> {
  try {
    const { stdout } = await exec(
      'git',
      ['rev-parse', '--path-format=absolute', '--git-common-dir'],
      { cwd },
    );
    const gitDir = stdout.trim();
    return path.basename(gitDir) === '.git' ? path.dirname(gitDir) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Finds the default branch of the repository from the `origin/HEAD` ref, such
 * as `main`. Fails with guidance when the ref is not set, which happens in
 * repositories that were not cloned from the remote.
 */
export async function getDefaultBranch(
  cwd = process.cwd(),
  exec: ExecFn = defaultExec,
): Promise<string> {
  let stdout: string;
  try {
    ({ stdout } = await exec(
      'git',
      ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'],
      { cwd },
    ));
  } catch (error) {
    throw new Error(
      `Could not find the default branch of the "origin" git remote (${escapeControl(
        errorMessage(error),
      )}). Run "git remote set-head origin --auto", or pass --entity.`,
    );
  }
  const branch = stdout.trim().replace(/^origin\//, '');
  if (!branch) {
    throw new Error(
      'The default branch of the "origin" git remote is empty. Run "git remote set-head origin --auto", or pass --entity.',
    );
  }
  return branch;
}
