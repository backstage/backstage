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

import {
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import {
  ANNOTATION_LOCATION,
  ANNOTATION_SOURCE_LOCATION,
  CompoundEntityRef,
  Entity,
  parseLocationRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import { Config } from '@backstage/config';
import { InputError, NotFoundError, toError } from '@backstage/errors';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { TemplateEntityV1beta3 } from '@backstage/plugin-scaffolder-common';
import fs from 'fs-extra';
import os from 'node:os';

export async function getWorkingDirectory(
  config: Config,
  logger: LoggerService,
): Promise<string> {
  if (!config.has('backend.workingDirectory')) {
    return os.tmpdir();
  }

  const workingDirectory = config.getString('backend.workingDirectory');
  try {
    // Check if working directory exists and is writable
    await fs.access(workingDirectory, fs.constants.F_OK | fs.constants.W_OK);
    logger.info(`using working directory: ${workingDirectory}`);
  } catch (err) {
    const error = toError(err);
    logger.error(
      `working directory ${workingDirectory} ${
        error.code === 'ENOENT' ? 'does not exist' : 'is not writable'
      }`,
    );
    throw error;
  }
  return workingDirectory;
}

/**
 * Gets the base URL of the entity location that points to the source location
 * of the entity description within a repo. If there is not source location
 * or if it has an invalid type, undefined will be returned instead.
 *
 * For file locations this will return a `file://` URL.
 */
export function getEntityBaseUrl(entity: Entity): string | undefined {
  let location = entity.metadata.annotations?.[ANNOTATION_SOURCE_LOCATION];
  if (!location) {
    location = entity.metadata.annotations?.[ANNOTATION_LOCATION];
  }
  if (!location) {
    return undefined;
  }

  const { type, target } = parseLocationRef(location);
  if (type === 'url') {
    return target;
  } else if (type === 'file') {
    return `file://${target}`;
  }

  // Only url and file location are handled, as we otherwise don't know if
  // what the url is pointing to makes sense to use as a baseUrl
  return undefined;
}

/**
 * Will use the provided CatalogApi to go find the given template entity with an additional token.
 * Returns the matching template, or throws a NotFoundError if no such template existed.
 */
export async function findTemplate(options: {
  entityRef: CompoundEntityRef;
  catalog: CatalogService;
  credentials: BackstageCredentials;
}): Promise<TemplateEntityV1beta3> {
  const { entityRef, catalog, credentials } = options;

  if (entityRef.kind.toLowerCase() !== 'template') {
    throw new InputError(`Invalid kind, only 'Template' kind is supported`);
  }

  const template = await catalog.getEntityByRef(entityRef, {
    credentials,
  });
  if (!template) {
    throw new NotFoundError(
      `Template ${stringifyEntityRef(entityRef)} not found`,
    );
  }

  return template as TemplateEntityV1beta3;
}

/**
 * Takes a single unknown parameter and makes sure that it's a single string or
 * an array of strings, and returns as an array.
 */
export function parseStringsParam(
  param: unknown,
  paramName: string,
): string[] | undefined {
  if (param === undefined) {
    return undefined;
  }

  const array = [param].flat();
  if (array.some(p => typeof p !== 'string')) {
    throw new InputError(
      `Invalid ${paramName}, not a string or array of strings`,
    );
  }

  return array as string[];
}

export function parseNumberParam(
  param: unknown,
  paramName: string,
): number[] | undefined {
  return parseStringsParam(param, paramName)?.map(val => {
    const ret = Number.parseInt(val, 10);
    if (isNaN(ret)) {
      throw new InputError(
        `Invalid ${paramName} parameter "${val}", expected a number or array of numbers`,
      );
    }
    return ret;
  });
}

const ISO_TIMESTAMP =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export function parseDateParam(
  value: unknown,
  name: string,
): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (
    typeof value !== 'string' ||
    !ISO_TIMESTAMP.test(value) ||
    Number.isNaN(Date.parse(value))
  ) {
    throw new InputError(
      `Invalid ${name} parameter, expected an ISO 8601 timestamp`,
    );
  }
  return new Date(value).toISOString();
}

export function flattenParams<T>(...params: (undefined | T | T[])[]): T[] {
  return [...params].flat().filter(Boolean) as T[];
}
