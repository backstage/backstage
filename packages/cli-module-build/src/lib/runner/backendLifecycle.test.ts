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

/** @jest-environment node */

import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

it('exits immediately only with the backend preload and preserves standalone signal handling', async () => {
  for (const [channel, lifecycle] of [
    ['1', '1'],
    ['1', ''],
    ['', ''],
  ]) {
    for (const event of ['SIGINT', 'SIGTERM', 'restart']) {
      const child = spawn(
        process.execPath,
        [
          '--eval',
          `
        require(${JSON.stringify(
          require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
        )});
        if (${JSON.stringify(lifecycle)} === '1') {
          require(${JSON.stringify(
            require.resolve(
              '@backstage/cli-module-build/config/backendLifecycle.cjs',
            ),
          )});
        }
        process.on('SIGINT', () => {
          console.log('shutdown hook');
          process.exit(0);
        });
        process.on('SIGTERM', () => {
          console.log('shutdown hook');
          process.exit(0);
        });
        if (${JSON.stringify(event)} === 'restart') {
          process.emit('message', { type: '@backstage/cli/channel/shutdown' });
          process.exit(0);
        }
        process.emit(${JSON.stringify(event)}, ${JSON.stringify(event)});
      `,
        ],
        {
          detached: true,
          env: {
            ...process.env,
            BACKSTAGE_CLI_CHANNEL: channel,
          },
          timeout: 10_000,
        },
      );
      let stdout = '';
      let stderr = '';
      child.stdout!.on('data', data => {
        stdout += data;
      });
      child.stderr!.on('data', data => {
        stderr += data;
      });
      const [status, signal] = await once(child, 'close');
      expect(stderr).toBe('');
      const interrupted = lifecycle === '1' && event === 'SIGINT';
      const killedGroup = interrupted && process.platform !== 'win32';
      const exitStatus = interrupted ? 130 : 0;
      expect(status).toBe(killedGroup ? null : exitStatus);
      expect(signal).toBe(killedGroup ? 'SIGKILL' : null);
      expect(stdout.includes('shutdown hook')).toBe(
        lifecycle === '1' ? event !== 'SIGINT' : event !== 'restart',
      );
    }
  }
});

it('lets a forked TypeScript worker finish after disconnecting IPC', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'backstage-fork-'));
  try {
    const worker = join(dir, 'worker.cts');
    await writeFile(
      worker,
      `
      enum Result { Finished = 'finished' }
      process.once('disconnect', () => console.log(Result.Finished));
      process.disconnect();
    `,
    );
    const backend = spawnSync(
      process.execPath,
      [
        '--require',
        require.resolve(
          '@backstage/cli-module-build/config/backendLifecycle.cjs',
        ),
        '--require',
        require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
        '--eval',
        `
        const child = require('node:child_process').fork(process.argv[1]);
        child.once('exit', code => { process.exitCode = code ?? 1; });
      `,
        worker,
      ],
      { encoding: 'utf8', timeout: 10_000 },
    );
    expect(backend.error).toBeUndefined();
    expect(backend.status).toBe(0);
    expect(backend.stdout.trim()).toBe('finished');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it.each(['console first', 'IPC first', 'explicit cancellation'])(
  'runs one Windows shutdown hook for %s',
  delivery => {
    const result = spawnSync(
      process.execPath,
      [
        '--require',
        require.resolve(
          '@backstage/cli-module-build/config/backendLifecycle.cjs',
        ),
        '--eval',
        `
        Object.defineProperty(process, 'platform', { value: 'win32' });
        process.on('SIGINT', () => console.log('shutdown'));
        if (${JSON.stringify(
          delivery,
        )} === 'console first') process.emit('SIGINT');
        process.emit('message', {
          type: '@backstage/cli/channel/shutdown',
          signal: ${JSON.stringify(
            delivery === 'explicit cancellation'
              ? 'SIGINT'
              : 'terminal-interrupt',
          )},
        });
        if (${JSON.stringify(delivery)} === 'IPC first') process.emit('SIGINT');
      `,
      ],
      {
        encoding: 'utf8',
        env: { ...process.env, BACKSTAGE_CLI_GRACEFUL_INTERRUPT: '1' },
      },
    );
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('shutdown');
  },
);

it('uses the platform restart signal and can still interrupt an asynchronous drain', () => {
  for (const platform of ['win32', 'linux']) {
    const restartSignal = platform === 'win32' ? 'SIGINT' : 'SIGTERM';
    for (const handlers of [
      [],
      ['SIGINT'],
      ['SIGTERM'],
      ['SIGINT', 'SIGTERM'],
    ]) {
      const hasHandler = handlers.includes(restartSignal);
      for (const interrupt of hasHandler ? [false, true] : [false]) {
        const result = spawnSync(
          process.execPath,
          [
            '--eval',
            `
            require(${JSON.stringify(
              require.resolve(
                '@backstage/cli-module-build/config/backendLifecycle.cjs',
              ),
            )});
            // Test dispatch independently of native process-group termination.
            process.kill = () => true;
            // Select the restart branch after loading native dependencies.
            Object.defineProperty(process, 'platform', { value: ${JSON.stringify(
              platform,
            )} });
            for (const signal of ${JSON.stringify(handlers)}) {
              process.on(signal, () => {
                console.log('hook:' + signal);
                setTimeout(() => {
                  console.log('drained');
                  process.exit(0);
                }, 20);
              });
            }
            process.emit('message', { type: '@backstage/cli/channel/shutdown' });
            if (${interrupt}) {
              process.emit('SIGINT', 'SIGINT');
            }
            `,
          ],
          {
            encoding: 'utf8',
            env: { ...process.env },
            timeout: 10_000,
          },
        );
        expect(result.error).toBeUndefined();
        expect(result.stderr).toBe('');
        expect(result.status).toBe(interrupt ? 130 : 0);
        expect(result.stdout).toBe(
          hasHandler
            ? `hook:${restartSignal}\n${interrupt ? '' : 'drained\n'}`
            : '',
        );
      }
    }
  }
});

it('exits with 130 when the backend preload cannot signal its group', () => {
  const result = spawnSync(
    process.execPath,
    [
      '--eval',
      `
      Object.defineProperty(process, 'platform', { value: 'darwin' });
      require(${JSON.stringify(
        require.resolve(
          '@backstage/cli-module-build/config/backendLifecycle.cjs',
        ),
      )});
      process.kill = () => { throw Object.assign(new Error('permission denied'), { code: 'EPERM' }); };
      process.emit('SIGINT');
    `,
    ],
    { encoding: 'utf8', timeout: 10_000 },
  );
  expect(result.stderr).toContain('permission denied');
  expect(result.status).toBe(130);
});
