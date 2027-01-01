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

import Parser from '@apidevtools/swagger-parser';
import fs, { pathExists } from 'fs-extra';
import { loadYaml } from '../yaml';
import { cloneDeep } from 'lodash';
import { targetPaths } from '@backstage/cli-common';
import { resolve } from 'node:path';
import {
  CLIENT_RUNTIME_FILES,
  ClientRuntime,
  YAML_SCHEMA_PATH,
} from './constants';

export const getPathToFile = async (directory: string, filename: string) => {
  return resolve(directory, filename);
};

export const getRelativePathToFile = async (filename: string) => {
  return await getPathToFile(targetPaths.dir, filename);
};

export const assertExists = async (path: string) => {
  if (!(await pathExists(path))) {
    throw new Error(`Could not find ${path}.`);
  }
  return path;
};

export const getPathToOpenApiSpec = async (directory: string) => {
  return await assertExists(await getPathToFile(directory, YAML_SCHEMA_PATH));
};

export const getPathToCurrentOpenApiSpec = async () => {
  return await assertExists(await getRelativePathToFile(YAML_SCHEMA_PATH));
};

export async function loadAndValidateOpenApiYaml(path: string) {
  const yaml = loadYaml(await fs.readFile(path, 'utf8'));
  await Parser.validate(cloneDeep(yaml) as any);
  return yaml;
}

export function toGeneratorAdditionalProperties({
  initialValue,
  defaultValue,
}: {
  initialValue?: string;
  defaultValue?: Record<string, any>;
}) {
  const items = initialValue?.split(',') ?? [];
  const parsed = items.reduce(
    (acc, item) => {
      const [key, value] = item.split('=');
      return { ...acc, [key]: value };
    },
    { ...defaultValue },
  );
  return Object.entries(parsed)
    .map(([key, value]) => `${key}=${value}`)
    .join(',');
}

/**
 * Parses the comma-separated value of `--client-runtimes`. An absent or empty
 * value means that only the isomorphic client is generated.
 */
export function parseClientRuntimes(value?: string): ClientRuntime[] {
  const names = (value ?? '')
    .split(',')
    .map(name => name.trim())
    .filter(Boolean);
  const supported = Object.keys(CLIENT_RUNTIME_FILES);
  const unknown = names.filter(name => !supported.includes(name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown client runtime ${unknown
        .map(name => `'${name}'`)
        .join(
          ', ',
        )} in --client-runtimes, expected a comma-separated list of: ${supported.join(
        ', ',
      )}`,
    );
  }
  return [...new Set(names)] as ClientRuntime[];
}

/** The generated files that are not wanted for the selected runtimes. */
export function getDisabledClientRuntimeFiles(
  clientRuntimes: ClientRuntime[],
): string[] {
  return (Object.keys(CLIENT_RUNTIME_FILES) as ClientRuntime[])
    .filter(runtime => !clientRuntimes.includes(runtime))
    .map(runtime => CLIENT_RUNTIME_FILES[runtime]);
}

/**
 * The mustache flags for the selected runtimes. Only enabled runtimes are
 * included, since mustache treats the string "false" as truthy.
 */
export function getClientRuntimeProperties(
  clientRuntimes: ClientRuntime[],
): Record<string, boolean> {
  return Object.fromEntries(
    clientRuntimes.map(runtime => [
      `generate${runtime[0].toUpperCase()}${runtime.slice(1)}Client`,
      true,
    ]),
  );
}

export async function getOpenApiGeneratorKey(
  specPath: string,
): Promise<string> {
  const yaml = (await loadAndValidateOpenApiYaml(specPath)) as any;
  const version = yaml.openapi;

  if (!version) {
    throw new Error(`Could not determine OpenAPI version from ${specPath}`);
  }

  const semver = /^(\d+)\.(\d+)\.(\d+)(-.+)?$/.exec(version);
  if (!semver) {
    throw new Error(`Invalid OpenAPI version format ${version} in ${specPath}`);
  }
  const [, major, minor] = semver;
  const supportedVersions = ['3.0', '3.1'];

  const majorMinor = `${major}.${minor}`;
  if (!supportedVersions.includes(majorMinor)) {
    throw new Error(
      `Unsupported OpenAPI version ${version} in ${specPath}. Supported versions are: ${supportedVersions.join(
        ', ',
      )}`,
    );
  }

  return `v${majorMinor}`;
}
