/*
 * Copyright 2024 The Backstage Authors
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

// Development interrupts exit immediately; restart requests run shutdown hooks.
if (process.env.BACKSTAGE_CLI_BACKEND_LIFECYCLE === '1') {
  if (process.platform === 'win32') {
    // The kernel retains the tree even if this process crashes or is killed.
    const { Job } = require(process.env.BACKSTAGE_CLI_BACKEND_JOB_MODULE_PATH);
    const job = new Job();
    job.assign(process.pid);
  }
  const interrupt = () => {
    if (
      process.env.BACKSTAGE_CLI_BACKEND_PROCESS_GROUP === '1' &&
      process.platform !== 'win32'
    ) {
      try {
        process.kill(-process.pid, 'SIGKILL');
      } catch (error) {
        if (error.code !== 'ESRCH') {
          throw error;
        }
      }
    }
    process.exit(130);
  };
  process.on('SIGINT', interrupt);
  process.once('disconnect', interrupt);
  process.on('message', message => {
    if (message?.type === '@backstage/cli/channel/shutdown') {
      const signal = process.platform === 'win32' ? 'SIGINT' : 'SIGTERM';
      // Windows restarts use SIGINT without invoking the CLI's immediate exit.
      if (signal === 'SIGINT') {
        process.removeListener('SIGINT', interrupt);
      }
      try {
        if (!process.emit(signal, signal)) {
          process.exit(0);
        }
      } finally {
        if (signal === 'SIGINT') {
          process.prependListener('SIGINT', interrupt);
        }
      }
    }
  });
  process.send?.(
    { type: '@backstage/cli/channel/ready' },
    undefined,
    undefined,
    () => {},
  );
}

const { transformSync } = require('@swc/core');
const { addHook } = require('pirates');
const { Module } = require('node:module');

// This hooks into module resolution and overrides imports of packages that
// exist in the linked workspace to instead be resolved from the linked workspace.
if (process.env.BACKSTAGE_CLI_LINKED_WORKSPACE) {
  const { join: joinPath } = require('node:path');
  const { getPackagesSync } = require('@manypkg/get-packages');
  const { packages: linkedPackages, root: linkedRoot } = getPackagesSync(
    process.env.BACKSTAGE_CLI_LINKED_WORKSPACE,
  );

  // Matches all packages in the linked workspaces, as well as sub-path exports from them
  const replacementRegex = new RegExp(
    `^(?:${linkedPackages
      .map(pkg => pkg.packageJson.name)
      .join('|')})(?:/.*)?$`,
  );

  const origLoad = Module._load;
  Module._load = function requireHook(request, parent) {
    if (!replacementRegex.test(request)) {
      return origLoad.call(this, request, parent);
    }

    // The package import that we're overriding will always existing in the root
    // node_modules of the linked workspace, so it's enough to override the
    // parent paths with that single entry
    return origLoad.call(this, request, {
      ...parent,
      paths: [joinPath(linkedRoot.dir, 'node_modules')],
    });
  };
}

addHook(
  (code, filename) => {
    const transformed = transformSync(code, {
      filename,
      sourceMaps: 'inline',
      module: {
        type: 'commonjs',
        ignoreDynamic: true,
      },
      jsc: {
        target: 'es2024',
        parser: {
          syntax: 'typescript',
        },
      },
    });
    process.send?.({ type: 'watch', path: filename });
    return transformed.code;
  },
  { extensions: ['.ts', '.cts'], ignoreNodeModules: true },
);

addHook(
  (code, filename) => {
    process.send?.({ type: 'watch', path: filename });
    return code;
  },
  { extensions: ['.js', '.cjs'], ignoreNodeModules: true },
);

// Register module hooks, used by "type": "module" in package.json, .mjs and
// .mts files, as well as dynamic import(...)s, although dynamic imports will be
// handled be the CommonJS hooks in this file if what it points to is CommonJS.
Module.registerHooks(require('./nodeTransformHooks.mjs').syncHooks);
