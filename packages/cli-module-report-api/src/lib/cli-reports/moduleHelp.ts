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

import { parentPort, Worker, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { Writable } from 'node:stream';
import { stripVTControlCharacters } from 'node:util';
import { resolve } from 'node:path';
import { runCli } from '@backstage/cli-node';
import { exploreCliHelpPages } from './exploreCliHelpPages';
import type { CliHelpPage } from './types';

type ModuleInput = { dir: string; bin: string };
type ModulePages = Map<string, CliHelpPage[]>;

const protocol = { type: 'backstage.cli.help', version: 1 };

// Load all modules on one thread. Imports are synchronous and handlers can
// change process.env, write to stdout or exit after printing help.
export async function collectModulePages(
  modules: ModuleInput[],
): Promise<ModulePages> {
  if (!modules.length || process.env.BACKSTAGE_CLI_REPORTS_GENERIC) {
    return new Map();
  }
  const { FORCE_COLOR: _, ...env } = process.env;
  const worker = new Worker(__filename, {
    // The published worker is plain CommonJS. Preloading the TypeScript
    // transform there would turn cli-node's optional SWC peer into a requirement.
    execArgv: __filename.endsWith('.ts')
      ? ['-r', require.resolve('@backstage/cli-node/config/nodeTransform.cjs')]
      : [],
    workerData: { ...protocol, modules },
    env: { ...env, NO_COLOR: '1' },
  });
  const result: ModulePages = new Map();
  await new Promise<void>(finish => {
    worker.on('message', message => {
      if (
        message?.type === protocol.type &&
        message.version === protocol.version &&
        Array.isArray(message.pages)
      ) {
        result.set(message.dir, message.pages);
      }
    });
    // A failed worker leaves the remaining pages to normal --help discovery.
    worker.once('error', () => finish());
    worker.once('exit', () => finish());
  });
  return result;
}

async function runWorker(modules: ModuleInput[]) {
  const cwd = process.cwd;
  for (const { dir, bin } of modules) {
    try {
      // Workers cannot chdir. runCli uses process.cwd() to select package
      // command variants, so give it the same context as the binary.
      process.cwd = () => dir;
      const pages = await collectModuleHelp(dir, bin);
      parentPort!.postMessage({ ...protocol, dir, pages });
    } catch {
      // Unsupported modules fall back to their binary.
    } finally {
      process.cwd = cwd;
      process.exitCode = 0;
    }
  }
}

// A worker can encounter another copy of this file while loading the
// reporter's own help. Only the worker entry point should start discovery.
if (
  require.main === module &&
  parentPort &&
  workerData?.type === protocol.type &&
  workerData.version === protocol.version
) {
  runWorker(workerData.modules).then(() => process.exit(0));
}

// Command parsers write to stdout and often exit after printing help.
// Only intercept those calls on the worker thread.
async function capture(render: () => Promise<void>) {
  const exit = process.exit;
  const write = process.stdout.write;
  const writeError = process.stderr.write;
  const done = new Error('Help displayed');
  let exited = false;
  let failed = false;
  process.exitCode = 0;
  const chunks: Buffer[] = [];
  const output = new Writable({
    write(chunk, _encoding, callback) {
      if (!exited) chunks.push(chunk);
      callback();
    },
  });
  process.stdout.write = output.write.bind(output);
  // runCli may catch our exit signal and print it as an error. Only
  // consider output and the exit code up to the first exit attempt.
  const errors = new Writable({
    write(chunk, _encoding, callback) {
      if (!exited && chunk.length) failed = true;
      callback();
    },
  });
  process.stderr.write = errors.write.bind(errors);
  process.exit = ((code?: number | string | null) => {
    if (!exited && Number(code ?? process.exitCode ?? 0) !== 0) failed = true;
    exited = true;
    throw done;
  }) as typeof process.exit;
  try {
    await render();
  } catch (error) {
    if (error !== done) throw error;
  } finally {
    process.stderr.write = writeError;
    process.stdout.write = write;
    process.exit = exit;
  }
  const help = stripVTControlCharacters(Buffer.concat(chunks).toString());
  if (failed || !help.trim()) throw new Error('Failed to collect CLI help');
  return help;
}

async function collectModuleHelp(dir: string, bin: string) {
  const argv = [process.execPath, resolve(dir, bin)];
  process.argv = [...argv, '--help'];
  const load = createRequire(resolve(dir, 'package.json'));
  const { name, version } = load('./package.json');
  // A published reporter can still be inspecting a workspace module from
  // source. Resolve its transform from the module, just like its bin wrapper.
  if (!__filename.endsWith('.ts') && /\.[cm]?ts$/.test(load.resolve('.'))) {
    load('@backstage/cli-node/config/nodeTransform.cjs');
  }
  const modules = [load('.').default];
  return exploreCliHelpPages(
    args => {
      process.argv = [...argv, ...args];
      return capture(() => runCli({ modules, name, version }));
    },
    { serial: true },
  );
}
