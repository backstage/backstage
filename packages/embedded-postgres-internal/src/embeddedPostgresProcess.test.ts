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
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { delimiter, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import getPort from 'get-port';
import { startEmbeddedPostgres } from './startEmbeddedPostgres';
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
        import { stat, writeFile } from 'node:fs/promises';
        import { join } from 'node:path';
        export default class {
          constructor({ databaseDir, autoRehydrateSymlinks }) {
            this.passwordFile = join(databaseDir, 'password');
            this.autoRehydrateSymlinks = autoRehydrateSymlinks;
          }
          async initialise() {
            await writeFile(this.passwordFile, 'test');
            const disconnected = once(process, 'disconnect');
            const mode = process.platform === 'win32' ? undefined : (await stat(this.passwordFile)).mode & 0o777;
            process.send({ initializing: true, mode, autoRehydrateSymlinks: this.autoRehydrateSymlinks });
            await disconnected;
          }
          async start() { throw new Error('Worker already disconnected'); }
          async stop() {}
        }
      `,
    });
    const port = await getPort({ host: '127.0.0.1' });
    // Start the initialization fixture with a known umask in the supervisor.
    const checkPermissions =
      phase === 'initializing' && process.platform !== 'win32';
    const setup = checkPermissions
      ? `process.umask(0o022);
         process.on('exit', () => require('node:assert/strict').equal(process.umask(), 0o022));`
      : '';
    const child = spawn(
      process.execPath,
      [
        '--eval',
        `${setup}(${source})(${JSON.stringify(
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
          // Temporary fixture modules resolve the same native package as the real server.
          NODE_PATH: require.resolve
            .paths('embedded-postgres')
            ?.join(delimiter),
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
        ...(checkPermissions && { mode: 0o600 }),
        ...(phase === 'initializing' && { autoRehydrateSymlinks: true }),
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

it('reports a missing Windows shutdown command and cleans up after it becomes available', async () => {
  const temp = createMockDirectory();
  temp.setContent({
    node_modules: {
      '@embedded-postgres': {
        [`windows-${process.arch}`]: {
          'index.js': 'exports.pg_ctl = process.execPath;',
        },
      },
    },
    'database.mjs': `
      import childProcess from 'node:child_process';
      import { existsSync, writeFileSync } from 'node:fs';
      export default class {
        constructor({ databaseDir }) { this.databaseDir = databaseDir; }
        async initialise() {}
        async start() {
          this.process = childProcess.spawn(process.execPath, [
            '--eval',
            "setTimeout(() => process.exit(1), 4000); setInterval(() => { if (require('node:fs').existsSync(process.argv[1])) process.exit(); }, 25);",
            ${JSON.stringify(temp.resolve('stop-requested'))},
          ], { stdio: 'ignore' });
          this.process.spawnfile = ${JSON.stringify(
            temp.resolve('postgres.exe'),
          )};
          writeFileSync(${JSON.stringify(
            temp.resolve('directory'),
          )}, this.databaseDir);
          const execFile = childProcess.execFile;
          childProcess.execFile = (file, args, options, done) => {
            if (existsSync(${JSON.stringify(temp.resolve('repair'))})) {
              writeFileSync(${JSON.stringify(
                temp.resolve('stop-requested'),
              )}, '');
              done(null, '', '');
              return;
            }
            return execFile(file, args, options, done);
          };
          Object.defineProperty(process, 'platform', { value: 'win32' });
        }
      }
    `,
  });
  const database = await startEmbeddedPostgres({
    modulePath: temp.resolve('database.mjs'),
    connection: { user: 'postgres', password: 'test', port: 5432 },
  });
  const dir = await readFile(temp.resolve('directory'), 'utf8');
  try {
    await expect(database.close()).rejects.toThrow(
      /pg_ctl.*ENOENT|ENOENT.*pg_ctl/i,
    );
    await expect(readdir(dir)).resolves.toEqual([]);
  } finally {
    await writeFile(temp.resolve('repair'), '');
    await database.exited;
  }
  await expect(readFile(temp.resolve('stop-requested'), 'utf8')).resolves.toBe(
    '',
  );
  temp.clear();
  await expect(readdir(dir)).rejects.toMatchObject({ code: 'ENOENT' });
});
