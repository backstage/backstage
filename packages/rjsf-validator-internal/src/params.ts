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

// Builds the `params` of validation errors in the same shape as ajv, so that
// `transformErrors` code written for `@rjsf/validator-ajv8` keeps working.
// This is a Backstage addition that is not part of `@rjsf/validator-cfworker`.
//
// The engine doesn't report these details in a structured way, so they are
// read from the schema that holds the failing keyword, and from the error
// message for values that only the instance holds.

import { schemaNodeAt } from './errorMessage';
import type { CFWorkerValidationError } from './types';

const LIMIT_KEYWORDS = new Set([
  'maxItems',
  'maxLength',
  'maxProperties',
  'minItems',
  'minLength',
  'minProperties',
]);

const COMPARISONS: Record<string, string> = {
  exclusiveMaximum: '<',
  exclusiveMinimum: '>',
  maximum: '<=',
  minimum: '>=',
};

/** The ajv style description of an error, as found in `errorMessage` params. */
export interface AjvLikeError {
  instancePath: string;
  schemaPath: string;
  keyword: string;
  params: Record<string, unknown>;
  message: string;
}

/** Converts an instance location of the engine to a JSON pointer. */
export function instanceLocationToPointer(instanceLocation: string): string {
  return instanceLocation
    .replace(/^#/, '')
    .split('/')
    .map(segment => decodeURIComponent(segment))
    .join('/');
}

/** Records which subschemas matched for `oneOf` errors where more than one
 * did, like ajv's `passingSchemas`. The engine only reports how many matched,
 * so this is read from the full list of errors, before any are removed: a
 * subschema matched if no error was reported within it.
 *
 * @param errors - All errors from the engine, which are updated in place
 * @param rootSchema - The schema that the errors were produced by
 */
export function annotatePassingSchemas(
  errors: CFWorkerValidationError[],
  rootSchema: unknown,
) {
  for (const error of errors) {
    if (error.keyword !== 'oneOf') {
      continue;
    }
    const matches = Number(error.error.match(/\((\d+) matches\)/)?.[1]);
    const branches = schemaNodeAt(rootSchema, error.keywordLocation)?.oneOf;
    if (!(matches > 1) || !Array.isArray(branches)) {
      continue;
    }
    const failed = new Set<number>();
    const prefix = `${error.keywordLocation}/`;
    for (const other of errors) {
      // The schema location is shared by all items of an array, so only
      // count errors for this instance and its children
      if (
        other.keywordLocation.startsWith(prefix) &&
        (other.instanceLocation === error.instanceLocation ||
          other.instanceLocation.startsWith(`${error.instanceLocation}/`))
      ) {
        failed.add(
          Number(other.keywordLocation.slice(prefix.length).split('/')[0]),
        );
      }
    }
    error.passingSchemas = branches
      .map((_, index) => index)
      .filter(index => !failed.has(index));
  }
}

/** Builds the ajv style `params` for an error.
 *
 * @param error - The error from the engine
 * @param rootSchema - The schema that the error was produced by
 * @returns - The params, which are empty when there is nothing to report
 */
export function buildErrorParams(
  error: CFWorkerValidationError,
  rootSchema: unknown,
): Record<string, unknown> {
  const { keyword, error: message } = error;

  if (keyword === 'errorMessage') {
    return {
      errors: (error.replaced ?? []).map(replaced =>
        toAjvLikeError(replaced, rootSchema),
      ),
    };
  }
  if (keyword === 'required') {
    const missingProperty = message.match(/required property "(.*)"\.$/)?.[1];
    return missingProperty === undefined ? {} : { missingProperty };
  }
  if (keyword === 'dependencies' || keyword === 'dependentRequired') {
    const match = message.match(
      /^Instance has "(.*)" but does not have "(.*)"\.$/,
    );
    if (!match) {
      return {};
    }
    const [, property, missingProperty] = match;
    const parent = schemaNodeAt(rootSchema, error.keywordLocation);
    const deps = parent?.[keyword]?.[property];
    const depList = Array.isArray(deps) ? deps : [missingProperty];
    return {
      property,
      missingProperty,
      depsCount: depList.length,
      deps: depList.join(', '),
    };
  }
  if (keyword === 'additionalProperties') {
    const additionalProperty = message.match(/^Property "(.*)" does not/)?.[1];
    return additionalProperty === undefined ? {} : { additionalProperty };
  }
  if (keyword === 'propertyNames') {
    const propertyName = message.match(/^Property name "(.*)" does not/)?.[1];
    return propertyName === undefined ? {} : { propertyName };
  }
  if (keyword === 'uniqueItems') {
    const match = message.match(/indexes (\d+) and (\d+)/);
    if (!match) {
      return {};
    }
    // ajv names the later of the two items first
    const [first, second] = [Number(match[1]), Number(match[2])].sort(
      (a, b) => a - b,
    );
    return { i: second, j: first };
  }
  if (keyword === 'if') {
    return { failingKeyword: message.includes('"then"') ? 'then' : 'else' };
  }
  if (keyword === 'oneOf') {
    return { passingSchemas: error.passingSchemas ?? null };
  }

  const parent = schemaNodeAt(rootSchema, error.keywordLocation);
  if (!parent) {
    return {};
  }
  const value = parent[keyword];
  if (LIMIT_KEYWORDS.has(keyword)) {
    return { limit: value };
  }
  if (keyword in COMPARISONS) {
    return { comparison: COMPARISONS[keyword], limit: value };
  }
  switch (keyword) {
    case 'type':
      return { type: value };
    case 'multipleOf':
      return { multipleOf: value };
    case 'pattern':
      return { pattern: value };
    case 'format':
      return { format: value };
    case 'enum':
      return { allowedValues: value };
    case 'const':
      return { allowedValue: value };
    case 'contains':
      return { minContains: parent.minContains ?? 1 };
    default:
      return {};
  }
}

function toAjvLikeError(
  error: CFWorkerValidationError,
  rootSchema: unknown,
): AjvLikeError {
  return {
    instancePath: instanceLocationToPointer(error.instanceLocation),
    schemaPath: error.keywordLocation,
    keyword: error.keyword,
    params: buildErrorParams(error, rootSchema),
    message: error.error,
  };
}
