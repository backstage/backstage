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
import { stripVTControlCharacters, types } from 'node:util';
import { resolve } from 'node:path';
import { runCli, type CliCommandContext } from '@backstage/cli-node';
import { OpaqueCliModule, unwrapCliCommand } from '@internal/cli';

type Handler = (ctx: CliCommandContext) => Promise<void>;

type ModuleInput = { dir: string; bin: string };
type ModulePages = Map<string, Map<string, string>>;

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
        types.isMap(message.pages)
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
  for (const { dir, bin } of modules) {
    try {
      const pages = await collectModuleHelp(dir, bin);
      if (pages) parentPort!.postMessage({ ...protocol, dir, pages });
    } catch {
      // Unsupported modules fall back to their binary.
    } finally {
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
  const done = new Error('Help displayed');
  const chunks: Buffer[] = [];
  const output = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(chunk);
      callback();
    },
  });
  process.stdout.write = output.write.bind(output);
  process.exit = ((code?: number | string | null) => {
    if (Number(code ?? 0) === 0) throw done;
    throw new Error(`Help exited with code ${code}`);
  }) as typeof process.exit;
  try {
    await render();
  } catch (error) {
    if (error !== done) throw error;
  } finally {
    process.stdout.write = write;
    process.exit = exit;
  }
  return stripVTControlCharacters(Buffer.concat(chunks).toString());
}

// Dynamic imports of transpiled CommonJS handlers may wrap the default twice.
function unwrapHandler(value: Handler | { default: Handler }) {
  return typeof value === 'function' ? value : value.default;
}

async function collectModuleHelp(dir: string, bin: string) {
  const pages = new Map<string, string>();
  const argv = [process.execPath, resolve(dir, bin)];
  process.argv = [...argv, '--help'];
  const load = createRequire(resolve(dir, 'package.json'));
  const packageJson = load('./package.json');
  const { name, version } = packageJson;
  // A published reporter can still be inspecting a workspace module from
  // source. Resolve its transform from the module, just like its bin wrapper.
  if (!__filename.endsWith('.ts') && /\.[cm]?ts$/.test(load.resolve('.'))) {
    load('@backstage/cli-node/config/nodeTransform.cjs');
  }
  const cliModule = load('.').default;
  if (!OpaqueCliModule.isType(cliModule)) return undefined;
  const { commands } = OpaqueCliModule.toInternal(cliModule);
  const groups = new Map<string, string[]>([['', []]]);
  const entries = (await commands).map(unwrapCliCommand);
  // Leave selection between multiple implementations to the real binary.
  const paths = new Set<string>();
  const variants = new Set<string>();
  for (const { command } of entries) {
    const key = command.path.join(' ');
    if (paths.has(key)) variants.add(key);
    paths.add(key);
  }
  for (const { command, if: condition } of entries) {
    const { path, execute } = command;
    if (command.deprecated || command.experimental || path.includes('help')) {
      continue;
    }
    for (let i = 1; i < path.length; i++) {
      const group = path.slice(0, i);
      groups.set(group.join(' '), group);
    }
    if (variants.has(path.join(' '))) continue;
    if (condition && !(await condition({ dir, packageJson }))) continue;
    process.argv = [...argv, ...path, '--help'];
    const help = await capture(async () => {
      const handler = unwrapHandler(
        typeof execute === 'function'
          ? execute
          : (await execute.loader()).default,
      );
      await handler({
        args: ['--help'],
        info: { name: path.join(' '), usage: [name, ...path].join(' ') },
      });
    });
    if (help.trim()) pages.set(JSON.stringify(path), help);
  }
  // With no further arguments runCli renders the group's own help.
  for (const path of groups.values()) {
    process.argv = [...argv, ...path];
    const help = await capture(() =>
      runCli({ modules: [cliModule], name, version }),
    );
    if (help.trim()) pages.set(JSON.stringify(path), help);
  }
  return pages;
}
