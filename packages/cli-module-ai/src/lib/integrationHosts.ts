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

import { ConfigReader, type Config } from '@backstage/config';
import { ConfigSources } from '@backstage/config-loader';
import { errorMessage } from './errorMessage';
import {
  createHostKindResolver,
  gitHubHostFromEnv,
  type HostKindResolver,
} from './skillSource';

/** The hosts of the GitHub and GitLab integrations in a configuration. */
export function readIntegrationHosts(config: Config): {
  gitHubHosts: string[];
  gitLabHosts: string[];
} {
  const hosts = (key: string, defaultHost: string) =>
    (config.getOptionalConfigArray(`integrations.${key}`) ?? []).map(
      integration => integration.getOptionalString('host') ?? defaultHost,
    );
  return {
    gitHubHosts: hosts('github', 'github.com'),
    gitLabHosts: hosts('gitlab', 'gitlab.com'),
  };
}

/** Reads the app-config files in a directory once, without watching them. */
async function readConfig(rootDir: string): Promise<Config> {
  const source = ConfigSources.default({
    rootDir,
    argv: [],
    allowMissingDefaultConfig: true,
    watch: false,
  });
  for await (const { configs } of source.readConfigData()) {
    return ConfigReader.fromConfigs(configs);
  }
  return new ConfigReader({});
}

/**
 * Creates the resolver that tells GitHub and GitLab hosts apart, from
 * `GH_HOST` and from the integrations in the app-config files in `rootDir`,
 * if there are any. When the configuration cannot be read, the resolver only
 * knows the hosts that are always known, and `note` says why.
 */
export async function loadHostKindResolver(
  rootDir: string,
): Promise<{ hostKind: HostKindResolver; note?: string }> {
  const ghHost = gitHubHostFromEnv();
  let config: Config;
  try {
    config = await readConfig(rootDir);
  } catch (error) {
    return {
      hostKind: createHostKindResolver({ ghHost }),
      note: `the app-config files in ${rootDir} could not be read: ${errorMessage(
        error,
      )}`,
    };
  }
  try {
    return {
      hostKind: createHostKindResolver({
        ghHost,
        ...readIntegrationHosts(config),
      }),
    };
  } catch (error) {
    return {
      hostKind: createHostKindResolver({ ghHost }),
      note: `the integrations in the app-config files in ${rootDir} could not be read: ${errorMessage(
        error,
      )}`,
    };
  }
}
