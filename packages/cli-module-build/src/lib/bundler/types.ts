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

import { AppConfig, Config } from '@backstage/config';
import { BundlingPathsOptions } from './paths';
import { ConfigSchema } from '@backstage/config-loader';
import { RemoteSharedDependencies } from '@backstage/module-federation-common';
import type { PublicSourcesRegistry } from './publicSources';

export type ModuleFederationRemoteOptions = {
  // Unique name for this module federation bundle
  name: string;
  exposes?: {
    /**
     * Modules that should be exposed by this container.
     */
    [k: string]: string;
  };
  sharedDependencies: RemoteSharedDependencies;
};

export type BundlingOptions = {
  checksEnabled: boolean;
  isDev: boolean;
  frontendConfig: Config;
  getFrontendAppConfigs(): AppConfig[];
  additionalEntryPoints?: string[];
  // Entry points that should load after the app's own target entry, e.g.
  // auto-discovered plugin packages. Unlike additionalEntryPoints, these are
  // not evaluated before the app gets a chance to run its own bootstrap code.
  deferredEntryPoints?: string[];
  // Path to append to the detected public path, e.g. '/public'
  publicSubPath?: string;
  // Mode that the app is running in, 'protected' or 'public', default is 'public'
  appMode?: string;
  // An external linked workspace to include in the bundling
  linkedWorkspace?: string;
  moduleFederationRemote?: ModuleFederationRemoteOptions;
  webpack?: typeof import('webpack');
  // The public sources of the app, for use in the index template. They are
  // built by a separate compiler that must finish first.
  publicSources?: PublicSourcesRegistry;
};

export type ServeOptions = BundlingPathsOptions & {
  signal?: AbortSignal;
  targetDir?: string;
  checksEnabled: boolean;
  configPaths: string[];
  verifyVersions?: boolean;
  skipOpenBrowser?: boolean;
  moduleFederationRemote?: ModuleFederationRemoteOptions;
  // An external linked workspace to include in the bundling
  linkedWorkspace?: string;
};

export type BuildOptions = BundlingPathsOptions & {
  // Target directory, defaulting to paths.targetDir
  targetDir?: string;
  statsJsonEnabled: boolean;
  schema?: ConfigSchema;
  frontendConfig: Config;
  frontendAppConfigs: AppConfig[];
  fullConfig: Config;
  moduleFederationRemote?: ModuleFederationRemoteOptions;
  webpack?: typeof import('webpack');
};

export type BackendBundlingOptions = {
  checksEnabled: boolean;
  isDev: boolean;
  inspectEnabled: boolean;
  inspectBrkEnabled: boolean;
  require?: string;
  webpack?: typeof import('webpack');
};
