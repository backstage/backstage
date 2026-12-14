/*
 * Copyright 2021 The Backstage Authors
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

import { execSync, spawn, SpawnOptionsWithoutStdio } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import findProcess from 'find-process';

const executeCommand = (
  command: string,
  args: string[],
  options?: SpawnOptionsWithoutStdio,
): Promise<{
  exit: number;
  stdout: string;
  stderr: string;
}> => {
  return new Promise((resolve, reject) => {
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];

    const shell = process.platform === 'win32' && command !== process.execPath;
    const proc = spawn(command, args, { ...options, shell });

    proc.stdout?.on('data', data => {
      stdout.push(Buffer.from(data));
    });

    proc.stderr?.on('data', data => {
      stderr.push(Buffer.from(data));
    });

    proc.on('error', reject);
    proc.on('exit', code => {
      resolve({
        exit: code ?? 0,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
      });
    });
  });
};

const timeout = 25000;

jest.setTimeout(timeout * 2);

describe('end-to-end', () => {
  const cwd = path.resolve(__dirname, '../src/example-docs');
  const legacyCwd = path.resolve(__dirname, '../src/legacy-docs');
  const entryPoint = path.resolve(__dirname, '../bin/techdocs-cli');

  afterEach(async () => {
    // On Windows the pid of a spawned process may be wrong
    // Because of this, we should stop the MKDocs after the test
    // (e.g. https://github.com/nodejs/node/issues/4289#issuecomment-854270414)
    if (process.platform === 'win32') {
      const procs = await findProcess('name', 'mkdocs', true);
      procs.forEach((proc: { pid: number }) => {
        process.kill(proc.pid);
      });
    }
  });

  it('shows help text', async () => {
    const proc = await executeCommand(entryPoint, ['--help']);
    expect(proc.stdout).toContain('Usage: techdocs-cli [options]');
    expect(proc.exit).toEqual(0);
  });

  it('can generate', async () => {
    const proc = await executeCommand(entryPoint, ['generate', '--no-docker'], {
      cwd,
      timeout,
    });
    expect(proc.stdout).toContain('Successfully generated docs');
    expect(proc.exit).toEqual(0);
  });

  it('allows declared plugins without enabling undeclared plugins', async () => {
    const sourceDir = await mkdtemp(path.join(tmpdir(), 'techdocs-plugins-'));
    try {
      await mkdir(path.join(sourceDir, 'docs'));
      await writeFile(path.join(sourceDir, 'docs', 'index.md'), '# Home\n');
      await writeFile(
        path.join(sourceDir, 'mkdocs.yml'),
        'site_name: Test\nplugins:\n  - monorepo\n  - unapproved-plugin\n',
      );

      const proc = await executeCommand(
        process.execPath,
        [
          entryPoint,
          'generate',
          '--no-docker',
          '--disableExternalFonts',
          '--verbose',
          '--dangerouslyAllowAdditionalPlugins',
          'monorepo',
          'not-installed-plugin',
        ],
        { cwd: sourceDir, timeout },
      );

      expect(proc.stdout + proc.stderr).toMatch(
        /Removed unsupported MkDocs plugins from mkdocs.yml: unapproved-plugin\./,
      );
      expect(proc.stdout + proc.stderr).toMatch(
        /Config value:? 'plugins' = .*'monorepo'/,
      );
      expect(proc.stdout).toContain('Successfully generated docs');
      expect(proc.exit).toEqual(0);
    } finally {
      await rm(sourceDir, { recursive: true, force: true });
    }
  });

  it('can generate with DOCKER_* TLS variables and --no-docker option', async () => {
    const env = {
      DOCKER_HOST: 'tcp://localhost:2376',
      DOCKER_TLS_CERTDIR: '/certs',
      DOCKER_TLS_VERIFY: '1',
      DOCKER_CERT_PATH: '/certs/client',
      ...process.env,
    };
    const proc = await executeCommand(entryPoint, ['generate', '--no-docker'], {
      cwd,
      timeout,
      env,
    });
    expect(proc.stdout).toContain('Successfully generated docs');
    expect(proc.exit).toEqual(0);
  });

  it('can generate with --legacyCopyReadmeMdToIndexMd option', async () => {
    const proc = await executeCommand(
      entryPoint,
      ['generate', '--no-docker', '--legacyCopyReadmeMdToIndexMd'],
      {
        cwd: legacyCwd,
        timeout: timeout,
      },
    );
    expect(proc.stdout).toContain('Successfully generated docs');
    expect(proc.exit).toEqual(0);
  });

  it('can serve in mkdocs', async () => {
    const proc = await executeCommand(
      entryPoint,
      ['serve:mkdocs', '--no-docker'],
      { cwd, timeout },
    );
    expect(proc.stdout).toContain('Starting mkdocs server');
    expect(proc.exit).toEqual(0);
  });

  it('can serve in backstage', async () => {
    jest.setTimeout(30000);
    const proc = await executeCommand(entryPoint, ['serve', '--no-docker'], {
      cwd,
      timeout,
    });
    expect(proc.stdout).toContain('Starting mkdocs server');
    expect(proc.stdout).toContain('Serving docs in Backstage at');
    expect(proc.exit).toEqual(0);
  });
});
