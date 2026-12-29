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

import { OpaqueCliModule, unwrapCliCommand } from '@internal/cli';
import { runCli } from '@backstage/cli-node';
import type { CliModule } from '@backstage/cli-node';
import { version } from './version';
import { isPromise } from 'node:util/types';

type UninitializedFeature =
  | CliModule
  | CliModule[]
  | Promise<{ default: CliModule | CliModule[] }>;

interface TaggedFeature {
  feature: CliModule;
  /**
   * Where the module came from. `installed` modules were added individually,
   * while `bundle` modules were sourced from an array such as `cli-defaults`.
   * Bundled modules are a lower-priority layer that installed modules
   * override, see {@link applyOverrides}.
   */
  source: 'installed' | 'bundle';
}

interface Overrides {
  packageNames: Set<string>;
  paths: Set<string>;
}

/**
 * Collects what installed modules override: their package names, and the
 * paths of their commands that have no `if` condition. Commands with `if` are
 * not collected, since they are only active for some packages.
 */
async function collectOverrides(installed: CliModule[]): Promise<Overrides> {
  const overrides: Overrides = { packageNames: new Set(), paths: new Set() };
  for (const module of installed) {
    const { packageName, commands } = OpaqueCliModule.toInternal(module);
    overrides.packageNames.add(packageName);
    for (const registration of await commands) {
      const { command, if: condition } = unwrapCliCommand(registration);
      if (!condition) {
        overrides.paths.add(command.path.join(' '));
      }
    }
  }
  return overrides;
}

/**
 * Drops the run targets whose package command is not registered by any of
 * the kept modules, for example because it was removed by an override, and
 * warns about each dropped target.
 */
async function pruneRunTargets(modules: CliModule[]): Promise<CliModule[]> {
  const commandPaths = new Set<string>();
  for (const module of modules) {
    for (const registration of await OpaqueCliModule.toInternal(module)
      .commands) {
      commandPaths.add(unwrapCliCommand(registration).command.path.join(' '));
    }
  }

  // Every module is checked even if one of them fails, so that a broken
  // module cannot short-circuit the pruning of the others
  const settled = await Promise.allSettled(
    modules.map(async module => {
      const { packageName, commands, runTargets } =
        OpaqueCliModule.toInternal(module);
      const targets = await runTargets;
      if (!targets?.length) {
        return module;
      }
      const keptTargets = targets.filter(target =>
        commandPaths.has(target.options.packageCommand.join(' ')),
      );
      if (keptTargets.length === targets.length) {
        return module;
      }
      for (const dropped of targets) {
        if (!commandPaths.has(dropped.options.packageCommand.join(' '))) {
          console.warn(
            `Dropping the "${
              dropped.name
            }" run target, no kept module registers "${dropped.options.packageCommand.join(
              ' ',
            )}"`,
          );
        }
      }
      return OpaqueCliModule.createInstance('v1', {
        packageName,
        commands,
        runTargets: Promise.resolve(keptTargets),
      });
    }),
  );

  return settled.map(result => {
    if (result.status === 'rejected') {
      throw result.reason;
    }
    return result.value;
  });
}

/**
 * Applies the overrides of installed modules to a bundled module. The rules
 * are:
 *
 * 1. A bundled module whose package name matches an installed module is
 *    dropped, since it would otherwise register its commands twice.
 * 2. A bundled command without `if` is dropped when an installed module
 *    registers the same path without `if`.
 * 3. Everything else is kept. Commands with `if` are never dropped, and which
 *    one runs is decided when the command is invoked, falling back to the
 *    command without `if`.
 *
 * A module whose commands were all dropped is kept when it still registers
 * run targets, since its targets may run commands registered by other
 * modules. Run targets whose package command no module keeps are dropped
 * once all modules have been collected, in {@link CliInitializer}.
 *
 * @returns The module to use, or `undefined` if nothing is left of it.
 */
async function applyOverrides(
  module: CliModule,
  overrides: Overrides,
): Promise<CliModule | undefined> {
  const { packageName, commands, runTargets } =
    OpaqueCliModule.toInternal(module);
  if (overrides.packageNames.has(packageName)) {
    return undefined;
  }

  const all = await commands;
  const kept = all.filter(registration => {
    const { command, if: condition } = unwrapCliCommand(registration);
    return condition || !overrides.paths.has(command.path.join(' '));
  });
  if (kept.length === 0) {
    if (!(await runTargets)?.length) {
      return undefined;
    }
    return OpaqueCliModule.createInstance('v1', {
      packageName,
      commands: Promise.resolve([]),
      runTargets,
    });
  }
  if (kept.length === all.length) {
    return module;
  }
  return OpaqueCliModule.createInstance('v1', {
    packageName,
    commands: Promise.resolve(kept),
    ...(runTargets ? { runTargets } : {}),
  });
}

export class CliInitializer {
  #uninitiazedFeatures: Promise<TaggedFeature[]>[] = [];

  add(feature: UninitializedFeature) {
    if (isPromise(feature)) {
      this.#uninitiazedFeatures.push(
        feature.then(f => {
          const unwrapped = unwrapFeature(f.default);
          if (Array.isArray(unwrapped)) {
            return unwrapped.map(m => ({ feature: m, source: 'bundle' }));
          }
          return [{ feature: unwrapped, source: 'installed' }];
        }),
      );
    } else if (Array.isArray(feature)) {
      this.#uninitiazedFeatures.push(
        Promise.resolve(feature.map(m => ({ feature: m, source: 'bundle' }))),
      );
    } else {
      this.#uninitiazedFeatures.push(
        Promise.resolve([{ feature, source: 'installed' }]),
      );
    }
  }

  async #doInit(): Promise<CliModule[]> {
    const resolvedGroups = await Promise.all(this.#uninitiazedFeatures);
    const features = resolvedGroups.flat();

    for (const { feature } of features) {
      if (!OpaqueCliModule.isType(feature)) {
        throw new Error(`Unsupported feature type: ${(feature as any).$$type}`);
      }
    }

    // All installed modules are known before the bundled ones are filtered, so
    // the order in which modules were added does not matter.
    const installed = features
      .filter(f => f.source === 'installed')
      .map(f => f.feature);
    const bundled = features
      .filter(f => f.source === 'bundle')
      .map(f => f.feature);

    const overrides = await collectOverrides(installed);
    const keptBundled = await Promise.all(
      bundled.map(module => applyOverrides(module, overrides)),
    );

    return pruneRunTargets([
      ...installed,
      ...keptBundled.filter((m): m is CliModule => m !== undefined),
    ]);
  }

  /**
   * Actually parse argv and pass it to the command.
   */
  async run() {
    const modules = await this.#doInit();
    await runCli({ modules, name: 'backstage-cli', version });
  }
}

/** @internal */
export function unwrapFeature(
  feature: CliModule | CliModule[] | { default: CliModule | CliModule[] },
): CliModule | CliModule[] {
  if (Array.isArray(feature)) {
    return feature;
  }

  if ('$$type' in feature) {
    return feature;
  }

  // This is a workaround where default exports get transpiled to `exports['default'] = ...`
  // in CommonJS modules, which in turn results in a double `{ default: { default: ... } }` nesting
  // when importing using a dynamic import.
  // TODO: This is a broader issue than just this piece of code, and should move away from CommonJS.
  if ('default' in feature) {
    return feature.default;
  }

  return feature;
}
