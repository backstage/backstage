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

// Support for the `errorMessage` keyword of `ajv-errors`, which scaffolder
// templates use for custom error messages. This is a Backstage addition that
// is not part of `@rjsf/validator-cfworker`.
//
// Supported forms:
//   errorMessage: 'message'                    - replaces every error in the schema
//   errorMessage: { pattern: 'message' }       - replaces errors for one keyword
//   errorMessage: { properties: { a: 'm' } }   - replaces errors for one property
//   errorMessage: { items: ['m'] }             - replaces errors for one item
//   errorMessage: { required: { a: 'm' } }     - replaces one required error
//   errorMessage: { dependencies: { a: 'm' } } - replaces one dependency error
//   errorMessage: { _: 'message' }             - replaces all other errors
// Messages can insert values from the form data with JSON pointers, such as
// `${/name}`. References to other schema documents are not followed.

import type { CFWorkerValidationError } from './types';

type SchemaNode = Record<string, any>;

// Keywords whose subschemas apply to a child of the instance, and how many
// keyword location segments lead to the subschema
const CHILD_KEYWORDS: Record<string, number> = {
  additionalItems: 1,
  additionalProperties: 1,
  contains: 1,
  patternProperties: 2,
  prefixItems: 2,
  propertyNames: 1,
  properties: 2,
};

// Keywords whose subschemas apply to the same instance, likewise
const SAME_KEYWORDS: Record<string, number> = {
  allOf: 2,
  anyOf: 2,
  oneOf: 2,
  dependencies: 2,
  dependentSchemas: 2,
  if: 1,
  then: 1,
  else: 1,
  not: 1,
};

function unescape(segment: string) {
  return segment.replace(/~1/g, '/').replace(/~0/g, '~');
}

// Locations from the engine are JSON pointers with URI encoded segments
function decode(segment: string) {
  return unescape(decodeURIComponent(segment));
}

function encode(segment: string) {
  return encodeURI(segment.replace(/~/g, '~0').replace(/\//g, '~1')).replace(
    /#/g,
    '%23',
  );
}

function segmentsOf(location: string) {
  const trimmed = location.replace(/^#?\/?/, '');
  return trimmed ? trimmed.split('/') : [];
}

function join(segments: string[]) {
  return ['#', ...segments].join('/');
}

/** A schema along the keyword location of an error. */
interface Ancestor {
  node: SchemaNode;
  /** The keyword location segments that lead to this schema */
  keywordSegments: string[];
  /** The number of instance location segments that lead to this schema */
  instanceDepth: number;
}

/** Finds the schemas along the keyword location of an error, outermost first. */
function ancestorsOf(root: SchemaNode, keywordLocation: string): Ancestor[] {
  const raw = segmentsOf(keywordLocation);
  const segments = raw.map(decode);
  const ancestors: Ancestor[] = [];
  let node: unknown = root;
  let instanceDepth = 0;
  let i = 0;
  while (node && typeof node === 'object' && i < segments.length) {
    const current = node as SchemaNode;
    ancestors.push({
      node: current,
      keywordSegments: raw.slice(0, i),
      instanceDepth,
    });
    const keyword = segments[i];
    if (keyword === '$ref') {
      // Only references within the root schema document are followed, so
      // stop at references to other documents, or within embedded ones
      const ref = current.$ref;
      const embedded = ancestors.some(
        ancestor =>
          ancestor.node !== root && typeof ancestor.node.$id === 'string',
      );
      if (typeof ref !== 'string' || !ref.startsWith('#') || embedded) {
        break;
      }
      node = segmentsOf(ref)
        .map(decode)
        .reduce<any>((n, s) => n?.[s], root);
      i += 1;
    } else if (keyword === 'items') {
      const tuple = Array.isArray(current.items);
      node = tuple ? current.items[segments[i + 1]] : current.items;
      i += tuple ? 2 : 1;
      instanceDepth += 1;
    } else if (keyword in CHILD_KEYWORDS) {
      const steps = CHILD_KEYWORDS[keyword];
      node =
        steps === 2 ? current[keyword]?.[segments[i + 1]] : current[keyword];
      i += steps;
      instanceDepth += 1;
    } else if (keyword in SAME_KEYWORDS) {
      const steps = SAME_KEYWORDS[keyword];
      node =
        steps === 2 ? current[keyword]?.[segments[i + 1]] : current[keyword];
      i += steps;
    } else {
      break;
    }
  }
  return ancestors;
}

/** Finds the custom message that replaces an error, from the innermost schema that has one. */
function findMessage(
  root: SchemaNode,
  error: CFWorkerValidationError,
):
  | { message: string; instanceLocation: string; keywordLocation: string }
  | undefined {
  const ancestors = ancestorsOf(root, error.keywordLocation);
  const instance = segmentsOf(error.instanceLocation);
  const ownKeywordSegments = segmentsOf(error.keywordLocation).length - 1;

  for (let a = ancestors.length - 1; a >= 0; a--) {
    const { node, keywordSegments, instanceDepth } = ancestors[a];
    const errorMessage = node.errorMessage;
    if (errorMessage === undefined) {
      continue;
    }
    const instanceLocation = join(instance.slice(0, instanceDepth));
    const keywordLocation = join([...keywordSegments, 'errorMessage']);
    if (typeof errorMessage === 'string') {
      return { message: errorMessage, instanceLocation, keywordLocation };
    }
    if (!errorMessage || typeof errorMessage !== 'object') {
      continue;
    }

    let message: unknown;
    let messageLocation = instanceLocation;
    const child = instance[instanceDepth];
    if (child !== undefined) {
      // The error is for a property or item of the instance at this schema
      const isItem = /^\d+$/.test(child) && Boolean(errorMessage.items);
      message = (isItem ? errorMessage.items : errorMessage.properties)?.[
        decode(child)
      ];
      messageLocation = join(instance.slice(0, instanceDepth + 1));
    } else if (keywordSegments.length === ownKeywordSegments) {
      // The failing keyword belongs to this schema
      const forKeyword = errorMessage[error.keyword];
      if (error.keyword === 'required' && typeof forKeyword === 'object') {
        const name = error.error.match(/required property "(.*)"\.$/)?.[1];
        message = name === undefined ? undefined : forKeyword?.[name];
        if (name !== undefined) {
          messageLocation = join([
            ...instance.slice(0, instanceDepth),
            encode(name),
          ]);
        }
      } else if (
        error.keyword === 'dependencies' &&
        typeof forKeyword === 'object'
      ) {
        const name = error.error.match(/^Instance has "(.*?)" but/)?.[1];
        message = name === undefined ? undefined : forKeyword?.[name];
      } else {
        message = forKeyword;
      }
    }
    if (typeof message !== 'string') {
      message = errorMessage._;
      messageLocation = instanceLocation;
    }
    if (typeof message === 'string') {
      return { message, instanceLocation: messageLocation, keywordLocation };
    }
  }
  return undefined;
}

// Pointers can't contain braces, which also keeps matching linear
const TEMPLATE = /\$\{(\/[^{}]*)\}/g;

/** Fills in `${/pointer}` templates with values from the form data, like ajv-errors does. */
function interpolate(message: string, data: unknown): string {
  return message.replace(TEMPLATE, (_, pointer: string) => {
    let value = data;
    for (const segment of pointer.split('/').slice(1)) {
      const key = unescape(segment);
      if (
        value === null ||
        typeof value !== 'object' ||
        !Object.hasOwn(value, key)
      ) {
        value = undefined;
        break;
      }
      value = (value as Record<string, unknown>)[key];
    }
    return String(JSON.stringify(value));
  });
}

/** Replaces validation errors with the custom messages declared through the `errorMessage` keyword.
 *
 * @param errors - The engine errors, without summary errors
 * @param rootSchema - The schema that was validated against
 * @param data - The data that was validated, for message templates
 * @returns - The errors with custom messages applied, one per message and location
 */
export function applyErrorMessages(
  errors: CFWorkerValidationError[],
  rootSchema: unknown,
  data?: unknown,
): CFWorkerValidationError[] {
  if (!rootSchema || typeof rootSchema !== 'object') {
    return errors;
  }
  const result: CFWorkerValidationError[] = [];
  const replaced = new Set<string>();
  for (const error of errors) {
    const found = findMessage(rootSchema as SchemaNode, error);
    if (!found) {
      result.push(error);
      continue;
    }
    const message = interpolate(found.message, data);
    const key = `${found.instanceLocation}\n${message}`;
    if (!replaced.has(key)) {
      replaced.add(key);
      result.push({
        keyword: 'errorMessage',
        keywordLocation: found.keywordLocation,
        instanceLocation: found.instanceLocation,
        error: message,
      });
    }
  }
  return result;
}
