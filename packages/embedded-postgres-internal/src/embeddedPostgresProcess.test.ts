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
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import getPort from 'get-port';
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

const describeNonRoot = process.getuid?.() === 0 ? describe.skip : describe;
describeNonRoot('embedded Postgres helper', () => {
  const temp = createMockDirectory();

  it.each([
    'initializing',
    'before spawn',
    'starting',
    'ready',
    'exited',
    'supervisor exit',
  ])('cleans up on IPC disconnect while %s', async phase => {
    const source = compileSource();
    temp.setContent({
      'before spawn.mjs': `
          import { once } from 'node:events';
          import EmbeddedPostgres from ${JSON.stringify(
            pathToFileURL(require.resolve('embedded-postgres')).href,
          )};
          export default class extends EmbeddedPostgres {
            async start() {
              const disconnected = once(process, 'disconnect');
              process.send({ 'before spawn': true });
              await disconnected;
              await new Promise(resolve => setTimeout(resolve, 50));
              await super.start();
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
              // Simulate a server whose stderr readiness message never arrives.
              await new Promise(() => {});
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
          async stop() {}
        }
      `,
    });
    const port = await getPort({ host: '127.0.0.1' });
    const child = spawn(
      process.execPath,
      [
        '--eval',
        `(${source})(${JSON.stringify(
          ['ready', 'exited', 'supervisor exit'].includes(phase)
            ? require.resolve('embedded-postgres')
            : temp.resolve(`${phase}.mjs`),
        )})`,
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
        [['exited', 'supervisor exit'].includes(phase) ? 'ready' : phase]: true,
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
        if (process.platform === 'win32') {
          const platformPackage = `@embedded-postgres/windows-${process.arch}`;
          const binaryModule = require.resolve(platformPackage, {
            paths: [dirname(require.resolve('embedded-postgres'))],
          });
          const { pg_ctl } = await import(pathToFileURL(binaryModule).href);
          execFileSync(pg_ctl, [
            'stop',
            '-D',
            join(temp.path, dir!),
            '-m',
            'fast',
          ]);
        } else {
          process.kill(pid, 'SIGINT');
        }
        for (let attempt = 0; attempt < 400 && !postgresExited; attempt++) {
          try {
            process.kill(pid, 0);
          } catch (error) {
            postgresExited = (error as NodeJS.ErrnoException).code === 'ESRCH';
          }
          if (!postgresExited) await delay(10);
        }
      }
      expect(postgresExited).toBe(true);
      if (phase === 'supervisor exit') {
        child.kill('SIGKILL');
        await exited;
        for (
          let i = 0;
          i < 100 && (await readdir(temp.path)).includes(dir!);
          i++
        ) {
          await delay(25);
        }
      }
    } finally {
      if (child.connected) child.disconnect();
      await exited;
    }
    expect(child.exitCode === 0).toBe(phase !== 'supervisor exit');
    expect((await readdir(temp.path)).sort()).toEqual([
      'before spawn.mjs',
      'initializing.mjs',
      'starting.mjs',
      ...(phase === 'starting' && process.platform !== 'win32'
        ? ['stopped']
        : []),
    ]);
  });
});
