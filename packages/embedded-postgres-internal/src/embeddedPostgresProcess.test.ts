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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { transformFileSync } from '@swc/core';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve as resolvePath } from 'node:path';
import { pathToFileURL } from 'node:url';
import getPort from 'get-port';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

function compileSource() {
  const { code } = transformFileSync(
    require.resolve('./embeddedPostgresProcess'),
    {
      jsc: { parser: { syntax: 'typescript' }, target: 'es2022' },
      module: { type: 'commonjs', ignoreDynamic: true },
    },
  );
  return execFileSync(
    process.execPath,
    [
      '--eval',
      `${code};process.stdout.write(module.exports.embeddedPostgresProcess.toString());`,
    ],
    { encoding: 'utf8' },
  );
}

describe('embeddedPostgresProcess', () => {
  const mockDir = createMockDirectory();
  describe('forced cleanup', () => {
    it('collects descendants after blocked shutdown, worker death, and supervisor death without stopping unrelated processes', async () => {
      const source = compileSource();
      for (const {
        initializing,
        killHelper,
        killWorker,
        stopMode = 'hang',
      } of [
        { initializing: false, killHelper: false, killWorker: false },
        { initializing: true, killHelper: false, killWorker: false },
        { initializing: false, killHelper: true, killWorker: false },
        { initializing: false, killHelper: false, killWorker: true },
        {
          initializing: false,
          killHelper: true,
          killWorker: false,
          stopMode: 'resolve',
        },
        {
          initializing: false,
          killHelper: true,
          killWorker: false,
          stopMode: 'reject',
        },
      ]) {
        const unrelated = spawn(
          process.execPath,
          ['--eval', 'setInterval(() => {}, 1000)'],
          {
            stdio: 'ignore',
            detached: true,
          },
        );
        const unrelatedExit = once(unrelated, 'exit');
        const fakeModule = resolvePath(mockDir.path, 'fake-postgres.mjs');
        const descendantPath = resolvePath(mockDir.path, 'descendant.pid');
        const workerPath = resolvePath(mockDir.path, 'worker.pid');
        let stopImplementation = 'new Promise(() => {})';
        if (stopMode === 'resolve') {
          stopImplementation = 'Promise.resolve()';
        } else if (stopMode === 'reject') {
          stopImplementation = "Promise.reject(new Error('stop failed'))";
        }
        writeFileSync(
          fakeModule,
          `
          import { writeFile } from 'node:fs/promises';
          import { spawn } from 'node:child_process';
          export default class {
            constructor(options) { this.dir = options.databaseDir; }
            async initialise() {
              await writeFile(${JSON.stringify(
                workerPath,
              )}, String(process.pid));
              const child = spawn(process.execPath, ['--eval', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
              await writeFile(${JSON.stringify(
                descendantPath,
              )}, String(child.pid));
              if (${initializing}) {
                process.send({ initializing: true });
                Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
              }
            }
            async start() {
              await writeFile(this.dir + '/postmaster.pid', ${JSON.stringify(
                String(unrelated.pid),
              )});
            }
            stop() { return ${stopImplementation}; }
          }
        `,
        );
        const helper = spawn(
          process.execPath,
          [
            '--eval',
            `(${source})(${JSON.stringify(fakeModule)}, ${JSON.stringify(
              require.resolve('@seydx/win-job'),
            )})`,
          ],
          {
            env: {
              ...process.env,
              TMPDIR: mockDir.path,
              TMP: mockDir.path,
              TEMP: mockDir.path,
            },
            stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
            detached: true,
          },
        );
        let stderr = '';
        helper.stderr!.on('data', data => {
          stderr += data;
        });
        const helperExit = once(helper, 'exit');
        let descendantCollected = false;
        try {
          const ready = once(helper, 'message');
          helper.send({
            user: 'postgres',
            password: 'postgres',
            port: 20000,
          });
          expect(await ready).toEqual([
            initializing ? { initializing: true } : { ready: true },
          ]);
          const databaseDirectories = readdirSync(mockDir.path).filter(name =>
            name.startsWith('backstage-embedded-db-'),
          );
          if (killWorker) {
            process.kill(Number(readFileSync(workerPath, 'utf8')), 'SIGKILL');
          } else if (killHelper) {
            helper.kill('SIGKILL');
          } else {
            helper.disconnect();
          }
          const result = await Promise.race([
            helperExit,
            delay(3000, 'timed out', { ref: false }),
          ]);
          expect({ result, stderr }).toEqual({
            result: killHelper ? [null, 'SIGKILL'] : [killWorker ? 1 : 0, null],
            stderr: '',
          });
          const descendantPid = Number(readFileSync(descendantPath, 'utf8'));
          for (let i = 0; i < 400; i++) {
            try {
              process.kill(descendantPid, 0);
            } catch {
              break;
            }
            await delay(10);
          }
          expect(() => process.kill(descendantPid, 0)).toThrow();
          descendantCollected = true;
          expect(
            readdirSync(mockDir.path).filter(name =>
              name.startsWith('backstage-embedded-db-'),
            ),
          ).toEqual(killHelper ? databaseDirectories : []);
          expect(() => process.kill(unrelated.pid!, 0)).not.toThrow();
        } finally {
          if (helper.exitCode === null && helper.signalCode === null) {
            helper.kill('SIGKILL');
            await helperExit;
          }
          if (!descendantCollected) {
            try {
              process.kill(
                Number(readFileSync(descendantPath, 'utf8')),
                'SIGKILL',
              );
            } catch {
              // Best-effort cleanup if the regression leaves a descendant running.
            }
          }
          unrelated.kill('SIGKILL');
          await unrelatedExit;
          mockDir.clear();
        }
      }
    }, 30_000);
  });
});

const describeNonRoot = process.getuid?.() === 0 ? describe.skip : describe;
describeNonRoot('embedded Postgres helper', () => {
  const temp = createMockDirectory();

  it.each(['initializing', 'before spawn', 'starting', 'ready', 'exited'])(
    'cleans up on IPC disconnect while %s',
    async phase => {
      const source = compileSource();
      temp.setContent({
        'before spawn.mjs': `
          import { once } from 'node:events';
          import { spawn } from 'node:child_process';
          import { writeFileSync } from 'node:fs';
          export default class {
            async initialise() {}
            async start() {
              const disconnected = once(process, 'disconnect');
              process.send({ 'before spawn': true });
              await disconnected;
              // Resume after the helper observes disconnect, before async rm completes.
              await Promise.resolve();
              this.process = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 5000)'], { stdio: 'ignore' });
              writeFileSync(${JSON.stringify(
                temp.resolve('spawned'),
              )}, String(this.process.pid));
              await new Promise(() => {});
            }
          }
        `,
        'starting.mjs': `
          import { writeFile } from 'node:fs/promises';
          import EmbeddedPostgres from ${JSON.stringify(
            pathToFileURL(require.resolve('embedded-postgres')).href,
          )};
          export default class extends EmbeddedPostgres {
            async start() {
              await super.start();
              process.send({ starting: true });
              // Bound the regression case so it cannot leave a server running.
              await new Promise(resolve => setTimeout(resolve, 10_000));
              await super.stop();
              throw new Error('Helper did not stop Postgres on disconnect');
            }
            async stop() {
              await super.stop();
              await writeFile(${JSON.stringify(temp.resolve('stopped'))}, '');
            }
          }
        `,
        'initializing.mjs': `
        import { once } from 'node:events';
        export default class {
          async initialise() {
            const disconnected = once(process, 'disconnect');
            process.send({ initializing: true });
            await disconnected;
          }
          async start() { throw new Error('Worker already disconnected'); }
        }
      `,
      });
      const port = await getPort({ host: '127.0.0.1' });
      const child = spawn(
        process.execPath,
        [
          '--eval',
          `(${source})(${JSON.stringify(
            phase === 'ready' || phase === 'exited'
              ? require.resolve('embedded-postgres')
              : temp.resolve(`${phase}.mjs`),
          )}, ${JSON.stringify(require.resolve('@seydx/win-job'))})`,
        ],
        {
          detached: true,
          stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
          env: {
            ...process.env,
            TMPDIR: temp.path,
            TEMP: temp.path,
            TMP: temp.path,
          },
        },
      );
      const exited = once(child, 'exit');
      try {
        const message = once(child, 'message');
        child.send({
          port,
          user: 'postgres',
          password: 'test',
          flags: { postgres: ['-h', '127.0.0.1', '-F'] },
        });
        const [result] = await Promise.race([message, exited]);
        expect(result).toEqual({
          [phase === 'exited' ? 'ready' : phase]: true,
        });
        const dir = (await readdir(temp.path)).find(entry =>
          entry.startsWith('backstage-embedded-db-'),
        );
        expect(dir).toBeDefined();
        let postgresExited = phase !== 'exited';
        if (phase === 'exited') {
          const pidFile = await readFile(
            join(temp.path, dir!, 'postmaster.pid'),
            'utf8',
          );
          const pid = Number(pidFile.split('\n')[0]);
          // Exit the database before disconnect without leaking SysV shared memory.
          process.kill(pid, 'SIGINT');
          for (let attempt = 0; attempt < 400 && !postgresExited; attempt++) {
            try {
              process.kill(pid, 0);
            } catch (error) {
              postgresExited =
                (error as NodeJS.ErrnoException).code === 'ESRCH';
            }
            if (!postgresExited) await delay(10);
          }
        }
        expect(postgresExited).toBe(true);
      } finally {
        if (child.connected) child.disconnect();
        await exited;
      }
      expect(child.exitCode).toBe(0);
      expect((await readdir(temp.path)).sort()).toEqual([
        'before spawn.mjs',
        'initializing.mjs',
        'starting.mjs',
        ...(phase === 'starting' ? ['stopped'] : []),
      ]);
    },
  );
});
