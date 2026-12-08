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

import path from 'node:path';
import { isError } from '@backstage/errors';
import lockfile from 'proper-lockfile';
import { errorMessage } from './errorMessage';
import { getGitDir } from './gitRemote';

const LOCK_NAME = 'backstage-ai-skills-sync.lock';

/**
 * A lock that is not refreshed for this long belongs to a process that has
 * stopped, and is taken over. The holder refreshes it every half of this.
 */
const STALE_MS = 30_000;

export interface SyncLockOptions {
  /** How long to wait for another sync to finish. */
  waitMs: number;
  /** How often to check whether the other sync has finished. */
  intervalMs?: number;
  /** Called once when another sync holds the lock. */
  onWait?: () => void;
  /** Where to keep the lock, by default in the git directory of `dir`. */
  lockPath?: string;
}

/**
 * Runs `fn` while holding a lock for the project in `dir`, so that syncs in
 * several processes, such as the hooks of agent sessions that start at the
 * same time, do not read and write the skills lock file and the skills
 * directories at once. The lock is kept in the git directory, so that it never
 * shows up as a change in the repository, and a lock that was left behind by
 * a process that stopped is taken over once it is stale.
 */
export async function withSyncLock<T>(
  dir: string,
  fn: () => Promise<T>,
  options: SyncLockOptions,
): Promise<T> {
  const lockfilePath =
    options.lockPath ?? path.join((await getGitDir(dir)) ?? dir, LOCK_NAME);
  let compromised: Error | undefined;
  const lockOptions = {
    lockfilePath,
    realpath: false,
    stale: STALE_MS,
    // By default a lost lock throws from a timer, which would crash the
    // process. It is reported when the sync finishes instead.
    onCompromised: (error: Error) => {
      compromised = error;
    },
  };
  const intervalMs = options.intervalMs ?? 1000;
  let release: () => Promise<void>;
  try {
    release = await lockfile.lock(dir, lockOptions);
  } catch (error) {
    if (!isError(error) || error.code !== 'ELOCKED') throw error;
    options.onWait?.();
    try {
      release = await lockfile.lock(dir, {
        ...lockOptions,
        retries: {
          retries: Math.max(1, Math.ceil(options.waitMs / intervalMs)),
          factor: 1,
          minTimeout: intervalMs,
          maxTimeout: intervalMs,
        },
      });
    } catch (retryError) {
      if (isError(retryError) && retryError.code === 'ELOCKED') {
        throw new Error(
          `Another skills sync is running in ${dir} and did not finish within ${Math.round(
            options.waitMs / 1000,
          )} seconds.`,
        );
      }
      throw retryError;
    }
  }
  let result: T;
  try {
    result = await fn();
  } finally {
    // A lost lock has already been released.
    if (!compromised) await release();
  }
  if (compromised) {
    throw new Error(
      `Lost the lock for the skills sync in ${dir}, so another sync may have run at the same time: ${errorMessage(
        compromised,
      )}`,
    );
  }
  return result;
}
