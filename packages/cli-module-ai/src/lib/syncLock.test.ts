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

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import lockfile from 'proper-lockfile';
import { withSyncLock } from './syncLock';

describe('withSyncLock', () => {
  let dir: string;
  let lockPath: string;

  beforeEach(() => {
    dir = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sync-lock-')),
    );
    lockPath = path.join(dir, 'sync.lock');
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('runs one sync at a time and waits for the other to finish', async () => {
    const order: string[] = [];
    let finishFirst!: () => void;
    const first = withSyncLock(
      dir,
      async () => {
        order.push('first start');
        await new Promise<void>(resolve => {
          finishFirst = resolve;
        });
        order.push('first end');
        return 1;
      },
      { waitMs: 5000, intervalMs: 20, lockPath },
    );
    await new Promise(resolve => setTimeout(resolve, 50));
    const onWait = jest.fn();
    const second = withSyncLock(
      dir,
      async () => {
        order.push('second');
        return 2;
      },
      { waitMs: 5000, intervalMs: 20, lockPath, onWait },
    );
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(order).toEqual(['first start']);
    finishFirst();

    await expect(Promise.all([first, second])).resolves.toEqual([1, 2]);
    expect(order).toEqual(['first start', 'first end', 'second']);
    expect(onWait).toHaveBeenCalledTimes(1);
    expect(fs.existsSync(lockPath)).toBe(false);
  });

  it('gives up after waiting, and releases the lock when the sync fails', async () => {
    const release = await lockfile.lock(dir, { lockfilePath: lockPath });
    try {
      await expect(
        withSyncLock(dir, async () => 'never', {
          waitMs: 100,
          intervalMs: 20,
          lockPath,
        }),
      ).rejects.toThrow(
        /Another skills sync is running in .* within 0 seconds/,
      );
    } finally {
      await release();
    }

    await expect(
      withSyncLock(
        dir,
        async () => {
          throw new Error('boom');
        },
        { waitMs: 100, lockPath },
      ),
    ).rejects.toThrow('boom');
    expect(fs.existsSync(lockPath)).toBe(false);
  });

  it('takes over a lock that a stopped process left behind', async () => {
    fs.mkdirSync(lockPath);
    const old = new Date(Date.now() - 60_000);
    fs.utimesSync(lockPath, old, old);

    await expect(
      withSyncLock(dir, async () => 'ran', { waitMs: 100, lockPath }),
    ).resolves.toBe('ran');
  });

  it('stops the sync as soon as the lock is lost', async () => {
    let aborted = false;
    await expect(
      withSyncLock(
        dir,
        signal =>
          new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () => {
              aborted = true;
              reject(signal.reason);
            });
            // Another process removes the lock while this sync holds it.
            fs.rmSync(lockPath, { recursive: true });
          }),
        { waitMs: 100, lockPath, staleMs: 2000 },
      ),
    ).rejects.toThrow(/Lost the lock .* so the sync was stopped/);
    expect(aborted).toBe(true);
  });

  it('keeps the lock in the git directory by default', async () => {
    execFileSync('git', ['init', '-q'], { cwd: dir });
    let held = false;
    await withSyncLock(
      dir,
      async () => {
        held = fs.existsSync(
          path.join(dir, '.git', 'backstage-ai-skills-sync.lock'),
        );
      },
      { waitMs: 100 },
    );
    expect(held).toBe(true);
    expect(
      execFileSync('git', ['status', '--porcelain'], { cwd: dir }),
    ).toEqual(Buffer.from(''));
  });
});
