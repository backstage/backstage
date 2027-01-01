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

// Adapted from @rjsf/validator-cfworker 6.11.0 (Apache-2.0) for use with RJSF 5.
// See the package README for details.

import * as CFWorkerJsonSchema from '@cfworker/json-schema';
import type { Schema } from '@cfworker/json-schema';
import {
  ignoredKeyword,
  initialBaseURI,
  schemaMapKeyword,
  Validator,
} from '@cfworker/json-schema';
import { ROOT_SCHEMA_PREFIX } from '@rjsf/utils';

import type {
  CFWorkerFormatChecker,
  CustomValidatorOptionsType,
} from './types';

/** Regular expression used to validate RJSF's `color` format. */
export const COLOR_FORMAT_REGEX =
  /^(#?([0-9A-Fa-f]{3}){1,2}\b|aqua|black|blue|fuchsia|gray|green|lime|maroon|navy|olive|orange|purple|red|silver|teal|white|yellow|(rgb\(\s*\b([0-9]|[1-9][0-9]|1[0-9][0-9]|2[0-4][0-9]|25[0-5])\b\s*,\s*\b([0-9]|[1-9][0-9]|1[0-9][0-9]|2[0-4][0-9]|25[0-5])\b\s*,\s*\b([0-9]|[1-9][0-9]|1[0-9][0-9]|2[0-4][0-9]|25[0-5])\b\s*\))|(rgb\(\s*(\d?\d%|100%)+\s*,\s*(\d?\d%|100%)+\s*,\s*(\d?\d%|100%)+\s*\)))$/;

/** Regular expression used to validate RJSF's `data-url` format. */
export const DATA_URL_FORMAT_REGEX =
  /^data:([a-z]+\/[a-z0-9-+.]+)?;(?:name=(.*);)?base64,(.*)$/;

/** The shape of the `@cfworker/json-schema` module used to reach its runtime format registry. */
interface FormatRegistryModule {
  /** The engine's runtime format registry, when the module exposes it. */
  format?: Record<string, CFWorkerFormatChecker>;
}

// The `time` and `date-time` formats as ajv-formats checked them, where the
// time zone is optional. Browsers' time inputs, used by the RJSF widgets,
// produce values without one.
const TIME_FORMAT_REGEX =
  /^(\d\d):(\d\d):(\d\d)(\.\d+)?(z|[+-]\d\d(?::?\d\d)?)?$/i;

function isTime(value: string): boolean {
  const match = TIME_FORMAT_REGEX.exec(value);
  if (!match) {
    return false;
  }
  const [hour, minute, second] = match.slice(1, 4).map(Number);
  return (
    (hour <= 23 && minute <= 59 && second <= 59) ||
    (hour === 23 && minute === 59 && second === 60)
  );
}

function isDateTime(value: string): boolean {
  const parts = value.split(/t|\s/i);
  const date = /^(\d{4})-(\d\d)-(\d\d)$/.exec(parts[0]);
  if (parts.length !== 2 || !date) {
    return false;
  }
  const [year, month, day] = date.slice(1).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= days[month - 1] &&
    isTime(parts[1])
  );
}

let hasWarnedMissingRegistry = false;

/** Installs the built-in RJSF formats into the engine registry, which is
 * shared by all validators.
 *
 * @param [targetRegistry] - The format registry to update; defaults to the `@cfworker/json-schema` module registry
 */
export function installFormats(
  targetRegistry = (CFWorkerJsonSchema as unknown as FormatRegistryModule)
    .format,
): void {
  // `format` is a runtime export in @cfworker/json-schema 4.x, although its
  // generated declaration file omits it. The engine reads this registry while
  // validating, so adding entries here is its supported runtime extension seam.
  // If a future release stops exposing it, keep validating without the extra
  // formats rather than failing every form.
  if (!targetRegistry) {
    if (!hasWarnedMissingRegistry) {
      hasWarnedMissingRegistry = true;
      // eslint-disable-next-line no-console
      console.warn(
        '@cfworker/json-schema did not expose its format registry, the color, data-url, time and date-time formats will not be validated as expected',
      );
    }
    return;
  }
  targetRegistry.color = value => COLOR_FORMAT_REGEX.test(value);
  targetRegistry['data-url'] = value => DATA_URL_FORMAT_REGEX.test(value);
  targetRegistry.time = isTime;
  targetRegistry['date-time'] = isDateTime;
}

// Keywords that only exist in later drafts. Draft 7 schemas are validated in
// 2019-09 mode, which would enforce these, while ajv ignored them.
const LATER_DRAFT_KEYWORDS = [
  '$recursiveAnchor',
  '$recursiveRef',
  'dependentRequired',
  'dependentSchemas',
  'maxContains',
  'minContains',
  'prefixItems',
  'unevaluatedItems',
  'unevaluatedProperties',
];
const SUBSCHEMA_KEYWORDS = new Set([
  'additionalItems',
  'additionalProperties',
  'allOf',
  'anyOf',
  'contains',
  'else',
  'if',
  'items',
  'not',
  'oneOf',
  'propertyNames',
  'then',
]);
const SUBSCHEMA_MAP_KEYWORDS = new Set([
  '$defs',
  'definitions',
  'dependencies',
  'dependentSchemas',
  'patternProperties',
  'properties',
]);

/** Makes a draft 7 schema validate in 2019-09 mode the way it did with ajv.
 * It removes keywords that only exist in later drafts, and replaces the
 * `nullable` keyword, which ajv supports as an OpenAPI extension, with the
 * equivalent `type`. Properties that share these names are left alone.
 * Modifies the schema in place.
 */
function translateKeywords(schema: unknown) {
  if (Array.isArray(schema)) {
    schema.forEach(translateKeywords);
    return;
  }
  if (!schema || typeof schema !== 'object') {
    return;
  }
  const node = schema as Record<string, unknown>;
  for (const keyword of LATER_DRAFT_KEYWORDS) {
    delete node[keyword];
  }
  // The engine reads draft-07 `dependencies` as a schema rather than a map,
  // so it misses references under names that it treats as keywords, like
  // `type` or `properties`. Move those to the later keyword, which it reads
  // as a map.
  const dependencies = node.dependencies as Record<string, unknown>;
  if (dependencies && typeof dependencies === 'object') {
    const moved = Object.keys(dependencies).filter(
      name =>
        (ignoredKeyword[name] || schemaMapKeyword[name]) &&
        !Array.isArray(dependencies[name]),
    );
    if (moved.length) {
      node.dependentSchemas = Object.fromEntries(
        moved.map(name => [name, dependencies[name]]),
      );
      moved.forEach(name => delete dependencies[name]);
    }
  }
  if (node.nullable === true) {
    // Like ajv, this only extends the type, while any `enum` or `const`
    // still applies as written
    const types = typeof node.type === 'string' ? [node.type] : node.type;
    if (Array.isArray(types) && !types.includes('null')) {
      node.type = [...types, 'null'];
    }
  }
  for (const [keyword, value] of Object.entries(node)) {
    if (SUBSCHEMA_KEYWORDS.has(keyword)) {
      translateKeywords(value);
    } else if (
      SUBSCHEMA_MAP_KEYWORDS.has(keyword) &&
      value &&
      typeof value === 'object'
    ) {
      for (const subschema of Object.values(value)) {
        if (!Array.isArray(subschema)) {
          translateKeywords(subschema);
        }
      }
    }
  }
}

/** Calls a function for every object within a schema, including itself. */
function forEachObject(
  node: unknown,
  fn: (value: Record<string, unknown>) => void,
) {
  if (Array.isArray(node)) {
    node.forEach(item => forEachObject(item, fn));
  } else if (node && typeof node === 'object') {
    fn(node as Record<string, unknown>);
    Object.values(node).forEach(item => forEachObject(item, fn));
  }
}

/** Removes the IDs that are declared within one schema from another.
 *
 * @param target - The schema to update in place
 * @param source - The schema whose IDs to remove
 * @returns - False when the target schema itself declares one of the IDs, so it can not be registered
 */
function removeSchemaIds(target: Schema, source: Schema | boolean): boolean {
  const ids = new Set<unknown>();
  forEachObject(source, node => {
    if (typeof node.$id === 'string') {
      ids.add(node.$id);
    }
  });
  if (ids.has(target.$id)) {
    return false;
  }
  forEachObject(target, node => {
    if (ids.has(node.$id)) {
      delete node.$id;
    }
  });
  return true;
}

/** Makes the root schema, which is registered under `ROOT_SCHEMA_PREFIX`,
 * also resolvable by its own `$id`, along with every subschema beneath it.
 *
 * @param validator - The validator whose schema lookup to extend
 * @param rootSchemaId - The root schema's own `$id`
 */
function aliasRootSchema(validator: Validator, rootSchemaId: string) {
  const lookup = (validator as unknown as { lookup: Record<string, Schema> })
    .lookup;
  const alias = new URL(ROOT_SCHEMA_PREFIX, initialBaseURI).href;
  let target: string;
  try {
    const url = new URL(rootSchemaId, initialBaseURI);
    url.hash = '';
    target = url.href;
  } catch {
    return;
  }
  for (const [uri, subschema] of Object.entries(lookup)) {
    if (uri === alias || uri.startsWith(`${alias}#`)) {
      const aliased = target + uri.slice(alias.length);
      lookup[aliased] ??= subschema;
    }
  }
}

/** Builds a schema-bound `@cfworker/json-schema` validator.
 *
 * @param schema - The schema the validator will use
 * @param [options={}] - The options used to configure schemas, draft behavior, and engine extension
 * @param [rootSchema] - The root schema to register for cross-schema `$ref` resolution
 * @param [rootSchemaId] - The root schema's own `$id`, which it is also registered under
 * @returns - The configured schema-bound validator
 */
export default function createCfworkerInstance(
  schema: Schema | boolean,
  options: CustomValidatorOptionsType = {},
  rootSchema?: Schema,
  rootSchemaId?: string,
): Validator {
  const {
    additionalMetaSchemas,
    draft = '7',
    extenderFn,
    shortCircuit = false,
  } = options;

  installFormats();

  // The engine annotates schemas during dereferencing. Clone every user-owned
  // schema so frozen RJSF fixtures and application schemas remain untouched.
  // Under draft 7 the engine ignores every keyword next to a `$ref`, while ajv
  // applies them. Its only other draft 7 specific behavior is shared with
  // 2019-09, so use that, with the keywords translated, to get the same
  // results as ajv.
  const copy = <V>(value: V): V => {
    const cloned = structuredClone(value);
    if (draft === '7') {
      translateKeywords(cloned);
    }
    return cloned;
  };
  const engineDraft = draft === '7' ? '2019-09' : draft;
  let validator = new Validator(copy(schema), engineDraft, shortCircuit);

  for (const additionalSchema of additionalMetaSchemas ?? []) {
    validator.addSchema(copy(additionalSchema), additionalSchema.$id);
  }
  if (rootSchema && rootSchema !== schema) {
    const root = copy(rootSchema);
    // The schema is often a part of the root schema. Any IDs declared within
    // it are already registered, and registering them again would fail.
    if (removeSchemaIds(root, schema)) {
      validator.addSchema(root, root.$id);
    }
  }
  if (rootSchemaId) {
    aliasRootSchema(validator, rootSchemaId);
  }
  if (typeof extenderFn === 'function') {
    validator = extenderFn(validator);
  }
  return validator;
}
