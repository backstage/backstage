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

import {
  ignoredKeyword,
  OutputUnit,
  Schema,
  schemaMapKeyword,
  Validator,
} from '@cfworker/json-schema';
import draft07MetaSchema from '../../schema/meta/json-schema-draft-07.json';
import { CompiledSchema, SchemaValidationError } from './types';

// Keywords that the engine reports an error for whenever one of their
// subschemas fails. These only repeat the more specific errors beneath them.
const SUMMARY_KEYWORDS = new Set([
  '$ref',
  'additionalItems',
  'allOf',
  'dependentSchemas',
  'if',
  'items',
  'patternProperties',
  'prefixItems',
  'properties',
  'unevaluatedItems',
  'unevaluatedProperties',
]);

// Keeps the most specific errors, by dropping summary errors that have other
// errors beneath them. A `false` schema under keywords such as
// `additionalProperties` reports a bare error for the child as well, which is
// dropped in favor of the more descriptive one for the parent. Errors from
// within `anyOf` and `oneOf` alternatives are more useful than the error
// saying that none matched, so those go last.
function convertErrors(errors: OutputUnit[]): SchemaValidationError[] {
  const parents = new Set<string>();
  for (const error of errors) {
    const location = error.keywordLocation;
    for (
      let i = location.indexOf('/');
      i !== -1;
      i = location.indexOf('/', i + 1)
    ) {
      parents.add(location.slice(0, i));
    }
  }
  const summaryLocation = (error: OutputUnit) =>
    error.keyword === 'if'
      ? error.keywordLocation.replace(
          /\/if$/,
          error.error.includes('"then"') ? '/then' : '/else',
        )
      : error.keywordLocation;
  const kept = errors.filter((error, index) => {
    if (error.keyword === 'false') {
      // The engine reports these right after the error for the parent
      const previous = errors[index - 1];
      return !(
        previous &&
        /^(additional|unevaluated)(Items|Properties)$/.test(previous.keyword) &&
        previous.instanceLocation ===
          error.instanceLocation.replace(/\/[^/]*$/, '')
      );
    }
    // These keywords also report direct failures, such as a missing dependent
    // property, which are not summaries
    const isSummary =
      SUMMARY_KEYWORDS.has(error.keyword) &&
      (!error.keyword.startsWith('depend') ||
        error.error.endsWith('does not match dependant schema.'));
    return !(isSummary && parents.has(summaryLocation(error)));
  });
  const isAlternative = (error: OutputUnit) =>
    error.keyword === 'anyOf' || error.keyword === 'oneOf';
  return kept
    .sort((a, b) => Number(isAlternative(a)) - Number(isAlternative(b)))
    .map(error => ({
      instancePath: decodeURIComponent(
        error.instanceLocation.replace(/^#/, ''),
      ),
      // The schema used `dependencies`, before it was translated
      keyword:
        error.keyword === 'dependentSchemas' ? 'dependencies' : error.keyword,
      message: error.error,
    }));
}

// Schemas and data are plain JSON, so this works without `structuredClone`.
// It also drops `undefined` values, which the engine refuses to process.
function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

// Whether the data holds values that change once stored as JSON. The engine
// treats a property that is `undefined` as present, while ajv treats it as
// absent, and it accepts non-finite numbers, which are stored as `null`.
function differsFromJson(value: unknown, depth: number = 0): boolean {
  if (
    value === undefined ||
    (typeof value === 'number' && !Number.isFinite(value))
  ) {
    return true;
  }
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (depth > 100) {
    // Such as for circular references, which copying reports as an error
    return true;
  }
  // Array.from also visits holes in sparse arrays, as undefined
  const items = Array.isArray(value) ? Array.from(value) : Object.values(value);
  for (const item of items) {
    if (differsFromJson(item, depth + 1)) {
      return true;
    }
  }
  return false;
}

/**
 * Throws if the schema declares a `$schema` other than draft-07, which is the
 * only dialect supported by the schema engines.
 */
export function checkSchemaDialect(schema: object) {
  const declared = (schema as { $schema?: unknown }).$schema;
  if (
    declared !== undefined &&
    !/^http:\/\/json-schema\.org\/draft-07\/schema#?$/.test(String(declared))
  ) {
    throw new TypeError(
      `Invalid JSON schema: unsupported $schema ${JSON.stringify(
        declared,
      )}, only http://json-schema.org/draft-07/schema# is supported`,
    );
  }
}

// Keywords whose values are subschemas, or maps or arrays of subschemas
const SUBSCHEMA_KEYWORDS = new Set([
  'additionalItems',
  'additionalProperties',
  'contains',
  'else',
  'if',
  'items',
  'not',
  'propertyNames',
  'then',
]);
const SUBSCHEMA_LIST_KEYWORDS = new Set(['allOf', 'anyOf', 'oneOf']);
const SUBSCHEMA_MAP_KEYWORDS = new Set([
  '$defs',
  'definitions',
  'dependencies',
  'dependentSchemas',
  'patternProperties',
  'properties',
]);

// Keywords that only exist in later drafts. Schemas are validated in 2019-09
// mode, which would enforce these, while ajv ignored them in draft-07 schemas.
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

/**
 * Makes a draft-07 schema validate in 2019-09 mode the way it did with ajv.
 * It removes keywords that only exist in later drafts, and replaces the
 * `nullable` keyword, which ajv supports as an OpenAPI extension, with the
 * equivalent standard keywords. Modifies the schema in place.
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
  // An empty reference points at the schema itself, like `#`, which is the
  // only form the engine resolves
  if (node.$ref === '') {
    node.$ref = '#';
  }
  if ('nullable' in node) {
    // Matches ajv, where `nullable` only extends the type, while any `enum`
    // or `const` still applies as written
    const types = typeof node.type === 'string' ? [node.type] : node.type;
    if (typeof node.nullable !== 'boolean') {
      throw new TypeError('Invalid JSON schema: nullable must be a boolean');
    }
    if (!Array.isArray(types)) {
      throw new TypeError(
        'Invalid JSON schema: nullable can not be used without type',
      );
    }
    if (node.nullable && !types.includes('null')) {
      node.type = [...types, 'null'];
    } else if (!node.nullable && types.includes('null')) {
      throw new TypeError(
        'Invalid JSON schema: type null contradicts nullable false',
      );
    }
    delete node.nullable;
  }
  for (const [keyword, value] of Object.entries(node)) {
    if (
      SUBSCHEMA_KEYWORDS.has(keyword) ||
      SUBSCHEMA_LIST_KEYWORDS.has(keyword)
    ) {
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

/**
 * Throws if any `$ref` in the schemas known to the validator can not be
 * resolved.
 */
function checkReferences(validator: Validator) {
  // This relies on internals of the engine, so it's skipped if they change.
  // Unresolved references are then reported when they are reached instead.
  const lookup = (validator as unknown as { lookup?: Record<string, unknown> })
    .lookup;
  if (!lookup || typeof lookup !== 'object') {
    return;
  }
  for (const subschema of Object.values(lookup)) {
    const ref = (subschema as { __absolute_ref__?: unknown } | null)
      ?.__absolute_ref__;
    if (typeof ref === 'string' && !(ref in lookup)) {
      throw new TypeError(
        `Invalid JSON schema, can't resolve reference ${JSON.stringify(
          (subschema as { $ref?: unknown }).$ref,
        )}`,
      );
    }
  }
}

/**
 * Compiles a schema with `@cfworker/json-schema`, which interprets schemas
 * instead of generating code. The extra schemas are made available for `$ref`
 * resolution by their `$id`. Throws if the schema is invalid.
 */
export function compileJsonSchema(options: {
  schema: object;
  extraSchemas: object[];
  allErrors: boolean;
}): CompiledSchema {
  const { schema, extraSchemas, allErrors } = options;
  // The engine does not check schemas by itself, so reject malformed ones
  // up front, like ajv does. The clone drops undefined values, which may be
  // present in schemas written in code.
  const plainSchema = cloneJson(schema);
  checkSchemaDialect(plainSchema);
  const schemaError = validateAgainstMetaSchema(plainSchema);
  if (schemaError) {
    throw new TypeError(
      `Invalid JSON schema, error at path ${
        schemaError.instancePath || '<root>'
      }: ${schemaError.message}`,
    );
  }

  // The schemas are draft-07, but the engine ignores all keywords next to a
  // `$ref` in its draft-07 mode, while ajv applies them. Its 2019-09 mode
  // applies them, and otherwise validates draft-07 keywords the same way.
  // The engine also annotates the schemas, so it gets copies.
  translateKeywords(plainSchema);
  const validator = new Validator(plainSchema as Schema, '2019-09', !allErrors);
  for (const extraSchema of extraSchemas) {
    const clone = cloneJson(extraSchema) as Schema;
    translateKeywords(clone);
    validator.addSchema(clone, clone.$id);
  }
  // The engine only resolves references when it reaches them, so check them
  // all up front, like ajv does
  checkReferences(validator);

  return data => {
    let result;
    try {
      // Validate the data as it would be stored, when that differs
      result = validator.validate(
        differsFromJson(data) ? cloneJson(data) : data,
      );
    } catch (error) {
      // Such as for circular references, or values that the engine doesn't
      // support, such as functions
      return [
        {
          instancePath: '',
          keyword: 'type',
          message: error instanceof Error ? error.message : String(error),
        },
      ];
    }
    return result.valid ? undefined : convertErrors(result.errors);
  };
}

let metaSchemaValidator: Validator | undefined;

/**
 * Validates a schema against the JSON Schema draft-07 meta schema, returning
 * the first error if any.
 */
export function validateAgainstMetaSchema(
  schema: object,
): SchemaValidationError | undefined {
  if (!metaSchemaValidator) {
    // ajv didn't check the URI formats of `$id` and `$ref`, and the engine
    // resolves references that aren't strictly valid URIs just fine
    const metaSchema = cloneJson(draft07MetaSchema) as any;
    for (const keyword of ['$id', '$schema', '$ref']) {
      delete metaSchema.properties[keyword].format;
    }
    metaSchemaValidator = new Validator(metaSchema as Schema, '7', false);
  }
  // Schemas written in code may hold undefined values, which are not part of
  // the schema
  const result = metaSchemaValidator.validate(cloneJson(schema));
  return result.valid ? undefined : convertErrors(result.errors)[0];
}
