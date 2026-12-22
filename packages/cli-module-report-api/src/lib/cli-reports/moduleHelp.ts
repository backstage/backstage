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

import { createRequire } from 'node:module';
import { Writable } from 'node:stream';
import { stripVTControlCharacters } from 'node:util';
import { resolve } from 'node:path';
import { runCli, type CliCommandContext } from '@backstage/cli-node';
import { OpaqueCliModule, unwrapCliCommand } from '@internal/cli';
import { createBinRunner } from '../util';

type Handler = (ctx: CliCommandContext) => Promise<void>;

export async function probeHelpPages(cwd: string, bin: string) {
  const messages: Record<string, unknown>[] = [];
  const probe = createBinRunner(cwd, '', {
    env: { BACKSTAGE_CLI_MODULE_HELP: '1' },
    onMessage(message) {
      if (
        message &&
        typeof message === 'object' &&
        'type' in message &&
        message.type === 'backstage.cli.help'
      ) {
        messages.push(message);
      }
    },
  });
  const output = await probe(
    '-r',
    require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
    __filename,
    bin,
  ).catch(() => undefined);
  if (output === undefined) return undefined;

  const done = messages.pop();
  if (done?.version !== 1 || done.kind !== 'done') return undefined;

  // Discard the whole batch if any page uses an unsupported format.
  const pages = new Map<string, string>();
  for (const { version, kind, path, help } of messages) {
    if (
      version !== 1 ||
      kind !== 'page' ||
      !Array.isArray(path) ||
      !path.every(part => typeof part === 'string') ||
      typeof help !== 'string'
    ) {
      return undefined;
    }
    const content = stripVTControlCharacters(help);
    if (content.trim()) {
      pages.set(JSON.stringify(path), content);
    }
  }
  return pages.has('[]') ? pages : undefined;
}

function send(
  message: { kind: 'page'; path: string[]; help: string } | { kind: 'done' },
) {
  return new Promise<void>((success, reject) => {
    process.send!(
      { type: 'backstage.cli.help', version: 1, ...message },
      (error: Error | null) => (error ? reject(error) : success()),
    );
  });
}

// Command parsers write to stdout and often exit after printing help.
// Only intercept those calls in the dedicated module subprocess.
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
    return exit(code);
  }) as typeof process.exit;
  try {
    await render();
  } catch (error) {
    if (error !== done) throw error;
  } finally {
    process.stdout.write = write;
    process.exit = exit;
  }
  return Buffer.concat(chunks).toString();
}

// Dynamic imports of transpiled CommonJS handlers may wrap the default twice.
function unwrapHandler(value: Handler | { default: Handler }) {
  return typeof value === 'function' ? value : value.default;
}

async function collectModuleHelp(bin: string) {
  const dir = process.cwd();
  const argv = [process.execPath, resolve(dir, bin)];
  process.argv = [...argv, '--help'];
  const load = createRequire(resolve(dir, 'package.json'));
  const { name, version } = load('./package.json');
  const cliModule = load('.').default;
  if (!OpaqueCliModule.isType(cliModule)) return;
  const { commands } = OpaqueCliModule.toInternal(cliModule);
  const groups = new Map<string, string[]>([['', []]]);
  const entries = (await commands).map(unwrapCliCommand);
  // A conditional variant may override an unconditional registration at the
  // same path. Leave the entire path to normal CLI dispatch in that case.
  const conditional = new Set(
    entries
      .filter(entry => entry.if)
      .map(entry => entry.command.path.join(' ')),
  );
  for (const { command } of entries) {
    const { path, execute } = command;
    if (command.deprecated || command.experimental || path.includes('help')) {
      continue;
    }
    for (let i = 1; i < path.length; i++) {
      const group = path.slice(0, i);
      groups.set(group.join(' '), group);
    }
    if (conditional.has(path.join(' '))) continue;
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
    await send({ kind: 'page', path, help });
  }
  // With no further arguments runCli renders the group's own help.
  for (const path of groups.values()) {
    process.argv = [...argv, ...path];
    const help = await capture(() =>
      runCli({ modules: [cliModule], name, version }),
    );
    await send({ kind: 'page', path, help });
  }
  await send({ kind: 'done' });
}

if (
  require.main === module &&
  process.send &&
  process.env.BACKSTAGE_CLI_MODULE_HELP === '1'
) {
  delete process.env.BACKSTAGE_CLI_MODULE_HELP;
  collectModuleHelp(process.argv[2]).then(
    () => process.exit(0),
    e => {
      console.error(e);
      process.exit(1);
    },
  );
}
