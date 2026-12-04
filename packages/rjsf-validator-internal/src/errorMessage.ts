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

// A light-weight replacement for the `errorMessage` keyword of `ajv-errors`.
// This is a Backstage addition that is not part of `@rjsf/validator-cfworker`.
//
// Supported forms, matching `ajv-errors`:
//   errorMessage: 'message'                  - replaces every error in the schema
//   errorMessage: { pattern: 'message' }     - replaces errors for one keyword
//   errorMessage: { properties: { a: 'm' } } - replaces errors for one property
//   errorMessage: { items: ['m'] }           - replaces errors for one item
//   errorMessage: { required: { a: 'm' } }   - replaces one required error
//   errorMessage: { dependencies: { a: 'm' } } - replaces one dependency error
//   errorMessage: { _: 'message' }           - replaces all other errors
// Messages can use templates with JSON pointers, such as `${/path}`, or with
// relative JSON pointers to the data that the schema with the message
// validates, such as `${0}`, `${1/name}` or `${0#}` for a property name.

import type { CFWorkerValidationError } from './types';

type SchemaNode = Record<string, any>;

interface Frame {
  node: SchemaNode;
  /** The number of keyword location segments that lead to this schema. */
  locationLength: number;
  /** The number of instance location segments that lead to this schema. */
  instanceDepth: number;
  /** The keyword that led to this schema from its parent. */
  keyword?: string;
}

// Keywords that hold a single subschema
const SCHEMA_KEYWORDS = new Set([
  'additionalItems',
  'additionalProperties',
  'contains',
  'else',
  'if',
  'not',
  'propertyNames',
  'then',
  'unevaluatedItems',
  'unevaluatedProperties',
]);

// Keywords that hold a map or array of subschemas
const SCHEMA_MAP_KEYWORDS = new Set([
  '$defs',
  'allOf',
  'anyOf',
  'definitions',
  'dependencies',
  'dependentSchemas',
  'oneOf',
  'patternProperties',
  'prefixItems',
  'properties',
]);

// Keywords whose subschemas apply to an item of an array instance
const ITEM_KEYWORDS = new Set(['additionalItems', 'items', 'prefixItems']);

// Keywords whose subschemas apply to a child of the instance
const CHILD_INSTANCE_KEYWORDS = new Set([
  'additionalItems',
  'additionalProperties',
  'items',
  'patternProperties',
  'prefixItems',
  'properties',
]);

function unescapeSegment(segment: string) {
  return segment.replace(/~1/g, '/').replace(/~0/g, '~');
}

// Schema and instance locations from the engine are URI encoded
function decodeSegment(segment: string) {
  return unescapeSegment(decodeURIComponent(segment));
}

function splitPointer(pointer: string): string[] {
  const trimmed = pointer.replace(/^#?\/?/, '');
  return trimmed ? trimmed.split('/').map(decodeSegment) : [];
}

// The base URI that schemas without an absolute `$id` are resolved against
const DEFAULT_BASE_URI = 'https://rjsf-validator.invalid/';

interface SchemaIds {
  /** The schemas that declare an ID, by their absolute and their own ID */
  byId: Map<string, SchemaNode>;
  /** The absolute ID of each schema that declares one */
  baseUris: Map<SchemaNode, string>;
}

const schemaIds = new WeakMap<SchemaNode, SchemaIds>();

/** Resolves a URI against a base URI, without its fragment. */
function resolveUri(uri: string, base: string): string | undefined {
  try {
    const url = new URL(uri, base);
    url.hash = '';
    return url.href;
  } catch {
    return undefined;
  }
}

/** Finds the schemas within the root schema that declare an ID. Relative
 * IDs are resolved against the ID of the schema that encloses them. */
function getSchemaIds(root: SchemaNode): SchemaIds {
  let ids = schemaIds.get(root);
  if (!ids) {
    const found: SchemaIds = { byId: new Map(), baseUris: new Map() };
    const visit = (node: unknown, base: string) => {
      if (Array.isArray(node)) {
        node.forEach(child => visit(child, base));
      } else if (node && typeof node === 'object') {
        const record = node as SchemaNode;
        let nodeBase = base;
        if (typeof record.$id === 'string' && !record.$id.startsWith('#')) {
          const absolute = resolveUri(record.$id, base);
          found.byId.set(record.$id.replace(/#$/, ''), record);
          if (absolute) {
            found.byId.set(absolute, record);
            found.baseUris.set(record, absolute);
            nodeBase = absolute;
          }
        }
        Object.values(record).forEach(child => visit(child, nodeBase));
      }
    };
    visit(root, DEFAULT_BASE_URI);
    ids = found;
    schemaIds.set(root, ids);
  }
  return ids;
}

/**
 * Resolves a reference within the root schema.
 *
 * @param root - The root schema
 * @param resource - The innermost schema with its own `$id` that holds the
 * reference, which references resolve against
 * @param ref - The reference
 */
function resolveRef(
  root: SchemaNode,
  resource: SchemaNode,
  ref: unknown,
): SchemaNode | undefined {
  if (typeof ref !== 'string') {
    return undefined;
  }
  // Supports references within the current resource, and to schemas by
  // their ID, relative to the current resource, optionally followed by a
  // JSON pointer
  const hashIndex = ref.indexOf('#');
  const id = hashIndex === -1 ? ref : ref.slice(0, hashIndex);
  const ids = getSchemaIds(root);
  let node: any = resource;
  if (id) {
    const base = ids.baseUris.get(resource) ?? DEFAULT_BASE_URI;
    const absolute = resolveUri(id, base);
    node = (absolute && ids.byId.get(absolute)) ?? ids.byId.get(id);
  }
  const fragment = hashIndex === -1 ? '' : ref.slice(hashIndex);
  for (const segment of splitPointer(fragment)) {
    node = node?.[segment];
  }
  return node && typeof node === 'object' ? node : undefined;
}

/** Lists the schemas that an error was produced beneath, outermost first. */
function collectFrames(root: SchemaNode, keywordLocation: string[]): Frame[] {
  const frames: Frame[] = [{ node: root, locationLength: 0, instanceDepth: 0 }];
  let node = root;
  let resource = root;
  let instanceDepth = 0;
  let i = 0;
  while (i < keywordLocation.length) {
    const keyword = keywordLocation[i];
    let next: SchemaNode | undefined;
    if (keyword === '$ref') {
      next = resolveRef(root, resource, node.$ref);
      i += 1;
    } else if (keyword === 'items' && !Array.isArray(node.items)) {
      next = node.items;
      i += 1;
    } else if (SCHEMA_KEYWORDS.has(keyword)) {
      next = node[keyword];
      i += 1;
    } else if (
      (keyword === 'items' || SCHEMA_MAP_KEYWORDS.has(keyword)) &&
      i + 1 < keywordLocation.length
    ) {
      next = node[keyword]?.[keywordLocation[i + 1]];
      i += 2;
    } else {
      break;
    }
    if (!next || typeof next !== 'object') {
      break;
    }
    if (CHILD_INSTANCE_KEYWORDS.has(keyword)) {
      instanceDepth += 1;
    }
    node = next;
    if (typeof node.$id === 'string') {
      resource = node;
    }
    frames.push({ node, locationLength: i, instanceDepth, keyword });
  }
  return frames;
}

function missingPropertyOf(error: CFWorkerValidationError) {
  if (error.keyword !== 'required') {
    return undefined;
  }
  return error.error.match(/required property "(.*)"\.$/)?.[1];
}

function dependencyOf(error: CFWorkerValidationError) {
  if (error.keyword !== 'dependencies') {
    return undefined;
  }
  return error.error.match(/^Instance has "(.*)" but does not have /)?.[1];
}

// Encodes a child the same way that the engine encodes instance locations
function childLocation(instanceLocation: string, child: string) {
  return `${instanceLocation}/${encodeURI(
    child.replace(/~/g, '~0').replace(/\//g, '~1'),
  ).replace(/#/g, '%23')}`;
}

/** Finds the schema that holds the keyword at the end of a keyword location.
 *
 * @param rootSchema - The schema that the keyword location starts in
 * @param keywordLocation - The keyword location of an error
 * @returns - The schema that holds the keyword, if it could be found
 */
export function schemaNodeAt(
  rootSchema: unknown,
  keywordLocation: string,
): SchemaNode | undefined {
  if (!rootSchema || typeof rootSchema !== 'object') {
    return undefined;
  }
  const segments = splitPointer(keywordLocation).slice(0, -1);
  const frames = collectFrames(rootSchema as SchemaNode, segments);
  const last = frames[frames.length - 1];
  return last.locationLength === segments.length ? last.node : undefined;
}

// Pointers can't contain braces, which also keeps matching linear
const TEMPLATE = /\$\{([^{}]+)\}/g;

/** Reads the value that a template pointer refers to, the same way that
 * `ajv-errors` does. Returns `undefined` for invalid pointers. */
function readTemplateValue(
  pointer: string,
  data: unknown,
  instanceSegments: string[],
): { value: unknown } | undefined {
  let start: unknown;
  let path: string;
  if (pointer.startsWith('/')) {
    start = data;
    path = pointer;
  } else {
    const match = pointer.match(/^(\d+)(#|\/.*)?$/);
    if (!match) {
      return undefined;
    }
    const up = Number(match[1]);
    if (up > instanceSegments.length) {
      return undefined;
    }
    const level = instanceSegments.length - up;
    if (match[2] === '#') {
      if (up >= instanceSegments.length) {
        return undefined;
      }
      // The name of the property or index, counting up from the current one
      const name = instanceSegments[instanceSegments.length - 1 - up];
      return { value: /^\d+$/.test(name) ? Number(name) : name };
    }
    start = data;
    for (const segment of instanceSegments.slice(0, level)) {
      start = (start as any)?.[segment];
    }
    path = match[2] ?? '';
  }
  let value = start;
  for (const segment of path.split('/').filter(Boolean)) {
    // Matches ajv, where a missing parent yields that missing value
    if (!value) {
      break;
    }
    // Template pointers are plain JSON pointers, without URI encoding
    value = (value as any)[unescapeSegment(segment)];
  }
  return { value };
}

/** Fills in the templates in a custom message. */
function interpolate(
  message: string,
  data: unknown,
  instanceLocation: string,
): string {
  if (!message.includes('${')) {
    return message;
  }
  const instanceSegments = splitPointer(instanceLocation);
  return message.replace(TEMPLATE, (template, pointer: string) => {
    const result = readTemplateValue(pointer, data, instanceSegments);
    return result ? String(JSON.stringify(result.value)) : template;
  });
}

/** Finds the custom message that replaces an error, from the innermost schema that has one. */
function findReplacement(
  root: SchemaNode,
  error: CFWorkerValidationError,
):
  | {
      message: string;
      instanceLocation: string;
      keywordLocation: string;
      dataLocation: string;
    }
  | undefined {
  const keywordLocation = splitPointer(error.keywordLocation);
  const instanceSegments = error.instanceLocation.split('/');
  const frames = collectFrames(root, keywordLocation);

  for (let f = frames.length - 1; f >= 0; f--) {
    const { node, locationLength, instanceDepth } = frames[f];
    const errorMessage = node.errorMessage;
    if (errorMessage === undefined) {
      continue;
    }
    const instanceLocation = instanceSegments
      .slice(0, instanceDepth + 1)
      .join('/');
    const location = `#${keywordLocation
      .slice(0, locationLength)
      .map(s => `/${s}`)
      .join('')}/errorMessage`;
    const [keyword] = keywordLocation.slice(locationLength);
    const missingProperty =
      locationLength === keywordLocation.length - 1
        ? missingPropertyOf(error)
        : undefined;
    // The child of the instance at this schema that the error is for, if any
    const childSegment = instanceSegments[instanceDepth + 1];
    const child =
      childSegment === undefined ? undefined : decodeSegment(childSegment);
    // Messages that replace all errors of a kind are reported once, for the
    // instance that the schema applies to, like ajv-errors does
    if (typeof errorMessage === 'string') {
      return {
        message: errorMessage,
        instanceLocation,
        keywordLocation: location,
        dataLocation: instanceLocation,
      };
    }
    if (!errorMessage || typeof errorMessage !== 'object') {
      continue;
    }

    let message: unknown;
    let messageLocation = instanceLocation;
    const dependency =
      locationLength === keywordLocation.length - 1
        ? dependencyOf(error)
        : undefined;
    if (child !== undefined) {
      // Errors for a child match by its property name or item index, no
      // matter which keywords of this schema led to it, such as `allOf`
      const childFrame = frames
        .slice(f + 1)
        .find(frame => frame.instanceDepth === instanceDepth + 1);
      const isItem = childFrame
        ? ITEM_KEYWORDS.has(childFrame.keyword!)
        : /^\d+$/.test(child);
      const childMessages = isItem
        ? errorMessage.items
        : errorMessage.properties;
      message = childMessages?.[child];
      messageLocation = childLocation(instanceLocation, child);
    } else if (keyword === 'required' && missingProperty) {
      const required = errorMessage.required;
      if (typeof required === 'object') {
        message = required?.[missingProperty];
        messageLocation = childLocation(instanceLocation, missingProperty);
      } else {
        message = required;
      }
    } else if (keyword === 'dependencies' && dependency !== undefined) {
      const dependencies = errorMessage.dependencies;
      message =
        typeof dependencies === 'object'
          ? dependencies?.[dependency]
          : dependencies;
    } else {
      message = errorMessage[keyword];
    }
    if (typeof message !== 'string') {
      message = errorMessage._;
      messageLocation = instanceLocation;
    }
    if (typeof message === 'string') {
      return {
        message,
        instanceLocation: messageLocation,
        keywordLocation: location,
        // Like ajv-errors, templates are relative to the data of the schema
        // that declares the message, even for messages about its children
        dataLocation: instanceLocation,
      };
    }
  }
  return undefined;
}

/** Replaces validation errors with the custom messages declared through the `errorMessage` keyword.
 *
 * @param errors - The cfworker errors, without summary errors
 * @param rootSchema - The schema that was validated against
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
  const byKey = new Map<string, CFWorkerValidationError>();
  for (const error of errors) {
    const replacement = findReplacement(rootSchema as SchemaNode, error);
    if (!replacement) {
      result.push(error);
      continue;
    }
    const message = interpolate(
      replacement.message,
      data,
      replacement.dataLocation,
    );
    const key = `${replacement.instanceLocation}\n${message}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.replaced!.push(error);
      continue;
    }
    const replaced: CFWorkerValidationError = {
      keyword: 'errorMessage',
      keywordLocation: replacement.keywordLocation,
      instanceLocation: replacement.instanceLocation,
      error: message,
      replaced: [error],
    };
    byKey.set(key, replaced);
    result.push(replaced);
  }
  return result;
}
