/*
 * Copyright 2020 The Backstage Authors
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

import { FSWatcher, watch } from 'chokidar';
import type { ChildProcess } from 'node:child_process';
import { IpcServer, ServerDataStore } from '../ipc';
import debounce from 'lodash/debounce';
import set from 'lodash/set';
import { fileURLToPath } from 'node:url';
import { isAbsolute as isAbsolutePath } from 'node:path';
import { performance } from 'node:perf_hooks';
import { targetPaths } from '@backstage/cli-common';

import spawn from 'cross-spawn';
import { startEmbeddedDb } from './startEmbeddedDb';

const loaderArgs = [
  '--enable-source-maps',
  '--require',
  require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
  // TODO: Support modules, although there's currently no way to load them since import() is transpiled to require()
];

export type RunBackendOptions = {
  /** The directory to run the backend process in, defaults to cwd */
  targetDir?: string;
  /** relative entry point path without extension, e.g. 'src/index' */
  entry: string;
  /** Whether to forward the --inspect flag to the node process */
  inspectEnabled?: boolean | string;
  /** Whether to forward the --inspect-brk flag to the node process */
  inspectBrkEnabled?: boolean | string;
  /** Additional modules to require via the --require flag to the node process */
  require?: string[];
  /** Additional modules to import via the --import flag to the node process */
  import?: string[];
  /** An external linked workspace to override module resolution towards */
  linkedWorkspace?: string;
  /** Config file paths from --config flags */
  configPaths?: string[];
  /** Cancels this backend when a containing repo start is interrupted. */
  signal?: AbortSignal;
};

function terminateBackendGroup(pid: number) {
  try {
    process.kill(-pid, 'SIGKILL');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ESRCH') {
      throw error;
    }
  }
}

function terminateBackend(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return;
  }
  if (process.platform === 'win32') {
    // The loader assigns itself to a kill-on-close Job before running user code.
    child.kill('SIGKILL');
  } else if (child.pid) {
    terminateBackendGroup(child.pid);
  }
}

function requestShutdown(child: ChildProcess, ready: boolean) {
  if (!ready || !child.connected) {
    terminateBackend(child);
    return;
  }
  child.send({ type: '@backstage/cli/channel/shutdown' }, error => {
    if (error) {
      terminateBackend(child);
    }
  });
}

export async function runBackend(options: RunBackendOptions) {
  const envEnv = process.env as { NODE_ENV: string };
  if (!envEnv.NODE_ENV) {
    envEnv.NODE_ENV = 'development';
  }

  // Set up the parent IPC server and bind the available services
  const server = new IpcServer();
  ServerDataStore.bind(server);

  const childEnv = { ...process.env };

  let exiting = false;
  let firstStart = true;
  let child: ChildProcess | undefined;
  let childReady = false;
  let watcher: FSWatcher | undefined = undefined;
  let shutdownPromise: Promise<void> | undefined;
  let embeddedDb: Awaited<ReturnType<typeof startEmbeddedDb>>;
  let restart: ReturnType<typeof debounce> | undefined = undefined;
  let ignoreEnterUntil = Infinity;
  let previousInputEndedWithCR = false;
  const stdinListener = (data: Buffer) => {
    // Handle each Enter immediately, independently of the file-watcher debounce.
    const input = data.toString();
    if (!input) {
      return;
    }
    let presses = input.split(/\r\n|[\r\n]/).length - 1;
    if (previousInputEndedWithCR && input.startsWith('\n')) {
      presses -= 1;
    }
    previousInputEndedWithCR = input.endsWith('\r');
    for (let i = 0; i < presses && !exiting; i++) {
      if (shutdownPromise) {
        if (child) {
          terminateBackend(child);
        }
      } else if (performance.now() >= ignoreEnterUntil) {
        void restartBackend();
      }
    }
  };
  const startup = new AbortController();
  let resolveExitPromise: () => void;
  let rejectExitPromise: (error: unknown) => void;
  const exitPromise = new Promise<void>((resolve, reject) => {
    resolveExitPromise = resolve;
    rejectExitPromise = reject;
  });

  async function handleSignal(signal: NodeJS.Signals) {
    if (exiting && signal !== 'SIGINT') {
      return;
    }
    exiting = true;
    if (signal === 'SIGINT' || !embeddedDb) {
      startup.abort();
    }
    restart?.cancel();
    void watcher?.close();

    if (signal === 'SIGINT') {
      // Do not wait for plugin hooks, including a drain already in progress.
      if (child) {
        terminateBackend(child);
      }
    } else {
      if (child && child.exitCode === null && child.signalCode === null) {
        await new Promise<void>(resolve => {
          child!.once('close', resolve);
          requestShutdown(child!, childReady);
        });
      }
      await embeddedDb?.close();
    }
    resolveExitPromise();
  }

  const signalHandler = (signal: NodeJS.Signals) => {
    handleSignal(signal).catch(rejectExitPromise);
  };
  const interrupt = () => signalHandler('SIGINT');
  const terminate = () => signalHandler('SIGTERM');
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', terminate);
  options.signal?.addEventListener('abort', interrupt, { once: true });
  if (options.signal?.aborted) {
    interrupt();
  }
  const removeListeners = () => {
    process.removeListener('SIGINT', interrupt);
    process.removeListener('SIGTERM', terminate);
    options.signal?.removeEventListener('abort', interrupt);
    process.stdin.removeListener('data', stdinListener);
  };
  exitPromise.then(removeListeners, removeListeners);

  try {
    embeddedDb = await Promise.race([
      startEmbeddedDb({
        configPaths: options.configPaths,
        targetDir: options.targetDir,
        signal: startup.signal,
      }),
      exitPromise.then(() => undefined),
    ]);
  } catch (error) {
    if (!exiting) {
      throw error;
    }
  }
  if (exiting) {
    return () => exitPromise;
  }
  if (embeddedDb) {
    const databaseKey = 'APP_CONFIG_backend_database';
    if (
      !childEnv.APP_CONFIG_backend &&
      !Object.keys(childEnv).some(
        key => key === databaseKey || key.startsWith(`${databaseKey}_`),
      )
    ) {
      childEnv[databaseKey] = JSON.stringify(embeddedDb.configOverride);
    } else {
      // Update the most specific existing variable for each override. Adding a
      // second variable for the same config path is rejected by the loader.
      const { client, connection } = embeddedDb.configOverride;
      const overrides: Array<[string[], unknown]> = [
        [['backend', 'database', 'client'], client],
        ...Object.entries(connection ?? {}).map(
          ([name, value]): [string[], unknown] => [
            ['backend', 'database', 'connection', name],
            value,
          ],
        ),
      ];
      for (const [path, value] of overrides) {
        const keys = path.map(
          (_, i) => `APP_CONFIG_${path.slice(0, i + 1).join('_')}`,
        );
        const index = keys.findLastIndex(key => Boolean(childEnv[key]));
        if (index < 0 || index === path.length - 1) {
          childEnv[keys[path.length - 1]] = JSON.stringify(value);
        } else {
          const key = keys[index];
          const raw = childEnv[key]!;
          // A string connection inherited from SQLite is replaced by an object.
          const object = raw.trimStart().startsWith('{') ? JSON.parse(raw) : {};
          childEnv[key] = JSON.stringify(
            set(object, path.slice(index + 1), value),
          );
        }
      }
    }
  }

  const watchedPaths = new Set<string>();

  async function restartBackend() {
    if (exiting) {
      return;
    }
    if (firstStart) {
      firstStart = false;
    } else {
      console.log();
      console.log('Change detected, restarting the development server...');
      console.log();
    }
    // If a re-trigger happens during an existing shutdown, we just ignore it
    if (shutdownPromise) {
      return;
    }

    if (child && child.exitCode === null && child.signalCode === null) {
      // We always wait for the existing process to exit, to make sure we don't get IPC conflicts
      shutdownPromise = new Promise(resolve => child!.once('exit', resolve));
      requestShutdown(child, childReady);
      await shutdownPromise;
      shutdownPromise = undefined;
    }

    // We've received a shutdown signal
    if (exiting) {
      return;
    }

    const optionArgs = new Array<string>();
    if (options.inspectEnabled) {
      const inspect =
        typeof options.inspectEnabled === 'string'
          ? `--inspect=${options.inspectEnabled}`
          : '--inspect';
      optionArgs.push(inspect);
    } else if (options.inspectBrkEnabled) {
      const inspect =
        typeof options.inspectBrkEnabled === 'string'
          ? `--inspect-brk=${options.inspectBrkEnabled}`
          : '--inspect-brk';
      optionArgs.push(inspect);
    }
    if (options.require) {
      for (const r of options.require) {
        optionArgs.push(`--require=${r}`);
      }
    }
    if (options.import) {
      for (const i of options.import) {
        optionArgs.push(`--import=${i}`);
      }
    }

    const userArgs = process.argv
      .slice(['node', 'backstage-cli', 'package', 'start'].length)
      .filter(arg => !optionArgs.includes(arg));

    childReady = false;
    child = spawn(
      process.execPath,
      [...loaderArgs, ...optionArgs, options.entry, ...userArgs],
      {
        stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
        cwd: options.targetDir,
        env: {
          ...childEnv,
          BACKSTAGE_CLI_LINKED_WORKSPACE: options.linkedWorkspace,
          BACKSTAGE_CLI_CHANNEL: '1',
          BACKSTAGE_CLI_BACKEND_LIFECYCLE: '1',
          BACKSTAGE_CLI_BACKEND_PROCESS_GROUP: '1',
          BACKSTAGE_CLI_BACKEND_JOB_MODULE_PATH:
            require.resolve('@seydx/win-job'),
          ESBK_TSCONFIG_PATH: targetPaths.resolveRoot('tsconfig.json'),
        },
        serialization: 'advanced',
        detached: true,
      },
    );

    ignoreEnterUntil = performance.now() + 2_000;
    server.addChild(child);

    const startedChild = child;
    if (process.platform !== 'win32' && startedChild.pid) {
      // Collect once on exit; later requests must not signal a potentially reused ID.
      const processGroup = startedChild.pid;
      startedChild.once('exit', () => terminateBackendGroup(processGroup));
    }
    // This captures messages sent by @esbuild-kit/cjs-loader
    child.on('message', (data: { type?: string } | null) => {
      if (
        data?.type === '@backstage/cli/channel/ready' &&
        child === startedChild
      ) {
        childReady = true;
      }
      if (!watcher) {
        return;
      }
      if (typeof data === 'object' && data?.type === 'watch') {
        let path = (data as { path: string }).path;
        if (path.startsWith('file:')) {
          path = fileURLToPath(path);
        }

        if (isAbsolutePath(path) && !watchedPaths.has(path)) {
          watchedPaths.add(path);
          watcher.add(path);
        }
      }
    });
  }

  restart = debounce(restartBackend, 100);
  restart();

  watcher = watch(['./package.json'], {
    cwd: process.cwd(),
    ignoreInitial: true,
    ignorePermissionErrors: true,
  }).on('all', () => restart!());

  // Trigger a restart or escalate an ongoing shutdown on Enter.
  process.stdin.on('data', stdinListener);

  return () => exitPromise;
}
