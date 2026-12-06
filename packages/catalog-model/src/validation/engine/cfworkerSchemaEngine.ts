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

import { OutputUnit, Schema, Validator } from '@cfworker/json-schema';
import draft07MetaSchema from '../../schema/meta/json-schema-draft-07.json';
import { SchemaEngine, SchemaValidationError } from './types';

// Keywords that cfworker reports a summary error for whenever one of their
// subschemas fails
const SUMMARY_KEYWORDS = new Set([
  '$ref',
  'if',
  'additionalItems',
  'additionalProperties',
  'allOf',
  'dependencies',
  'dependentSchemas',
  'items',
  'patternProperties',
  'prefixItems',
  'properties',
  'unevaluatedItems',
  'unevaluatedProperties',
]);

// Keywords whose errors only say that none of the alternatives matched. The
// errors from within the alternatives are usually more useful, so they are
// placed last, which also matches the order that ajv reports errors in.
const ALTERNATIVE_KEYWORDS = new Set(['anyOf', 'oneOf']);

// Keywords whose failures ajv reports for the parent instance, rather than
// for the subschema that failed
const PARENT_REPORTED_KEYWORDS = new Set([
  'additionalItems',
  'additionalProperties',
  'unevaluatedItems',
  'unevaluatedProperties',
]);

function encodePointerSegment(segment: string) {
  // Matches how the engine encodes pointer segments
  return encodeURI(segment.replace(/~/g, '~0').replace(/\//g, '~1')).replace(
    /#/g,
    '%23',
  );
}

// The instance location that a summary error is about, ending with a slash
// when it covers several children
function summaryChildLocation(error: OutputUnit) {
  const property = error.error.match(
    /^Property "(.*)" (does not|matches)/,
  )?.[1];
  if (property !== undefined) {
    return `${error.instanceLocation}/${encodePointerSegment(property)}`;
  }
  if (error.error.startsWith('Items did not match')) {
    return `${error.instanceLocation}/`;
  }
  return error.instanceLocation;
}

function isWithin(instanceLocation: string, location: string) {
  return location.endsWith('/')
    ? instanceLocation.startsWith(location)
    : instanceLocation === location ||
        instanceLocation.startsWith(`${location}/`);
}

// The engine reports a summary error for keywords such as `properties`
// whenever one of their subschemas fails, which only repeat the errors
// beneath them. A `false` subschema also reports an error of its own. This
// removes the redundant ones, keeping the same errors that ajv would report.
function removeRedundantErrors(errors: OutputUnit[]): OutputUnit[] {
  const summaryLocation = (error: OutputUnit) => {
    if (error.keyword === 'if') {
      // Summarizes the errors of the `then` or `else` schema next to it
      const branch = error.error.includes('"then"') ? 'then' : 'else';
      return error.keywordLocation.replace(/\/if$/, `/${branch}`);
    }
    if (
      error.keyword !== 'dependencies' &&
      error.keyword !== 'dependentSchemas'
    ) {
      return error.keywordLocation;
    }
    // These keywords also report direct failures, such as a missing
    // dependent property, and only summarize the errors of a dependent schema
    const key = error.error.match(
      /^Instance has "(.*)" but does not match dependant schema\.$/,
    )?.[1];
    return key === undefined
      ? undefined
      : `${error.keywordLocation}/${encodePointerSegment(key)}`;
  };

  // Index the errors by every instance location that they are at or beneath,
  // so that finding the errors within a location doesn't scan all of them
  const errorsWithin = new Map<string, OutputUnit[]>();
  for (const error of errors) {
    const segments = error.instanceLocation.split('/');
    for (let i = 1; i <= segments.length; i++) {
      const location = segments.slice(0, i).join('/');
      let list = errorsWithin.get(location);
      if (!list) {
        list = [];
        errorsWithin.set(location, list);
      }
      list.push(error);
    }
  }
  const findWithin = (
    location: string,
    predicate: (error: OutputUnit) => boolean,
  ) => {
    // A trailing slash stands for any location strictly beneath the parent
    const parent = location.endsWith('/') ? location.slice(0, -1) : location;
    return (errorsWithin.get(parent) ?? []).some(
      error =>
        (parent === location || error.instanceLocation !== parent) &&
        predicate(error),
    );
  };

  const summaries = new Set(
    errors.filter(error => {
      if (!SUMMARY_KEYWORDS.has(error.keyword)) {
        return false;
      }
      const location = summaryLocation(error);
      if (location === undefined) {
        return false;
      }
      return findWithin(
        summaryChildLocation(error),
        other =>
          other !== error &&
          // The location of `false` errors is an instance location
          (other.keyword === 'false'
            ? !PARENT_REPORTED_KEYWORDS.has(error.keyword)
            : other.keywordLocation.startsWith(`${location}/`)),
      );
    }),
  );

  // Errors for `false` subschemas beneath keywords whose own failure is
  // reported for the parent instance
  const suppressed = new Set<OutputUnit>();
  for (const error of errors) {
    if (PARENT_REPORTED_KEYWORDS.has(error.keyword) && !summaries.has(error)) {
      const location = summaryChildLocation(error);
      const parent = location.endsWith('/') ? location.slice(0, -1) : location;
      for (const other of errorsWithin.get(parent) ?? []) {
        if (
          other.keyword === 'false' &&
          isWithin(other.instanceLocation, location)
        ) {
          suppressed.add(other);
        }
      }
    }
  }
  return errors.filter(
    error => !summaries.has(error) && !suppressed.has(error),
  );
}

function convertErrors(errors: OutputUnit[]): SchemaValidationError[] {
  return removeRedundantErrors(errors)
    .sort(
      (a, b) =>
        Number(ALTERNATIVE_KEYWORDS.has(a.keyword)) -
        Number(ALTERNATIVE_KEYWORDS.has(b.keyword)),
    )
    .map(error => ({
      instancePath: decodeURIComponent(
        error.instanceLocation.replace(/^#/, ''),
      ),
      keyword: error.keyword,
      message: error.error,
    }));
}

// Throws for circular references, which can not be represented in JSON
function checkCycle(value: object, ancestors: Set<object>) {
  if (ancestors.has(value)) {
    throw new TypeError('Instance contains a circular reference');
  }
}

function isNonFiniteNumber(value: unknown) {
  return typeof value === 'number' && !Number.isFinite(value);
}

function needsNormalizing(
  value: unknown,
  ancestors: Set<object> = new Set(),
): boolean {
  if (value === undefined || isNonFiniteNumber(value)) {
    return true;
  }
  if (typeof value === 'object' && value !== null) {
    checkCycle(value, ancestors);
    ancestors.add(value);
    try {
      for (const item of Object.values(value)) {
        if (needsNormalizing(item, ancestors)) {
          return true;
        }
      }
    } finally {
      ancestors.delete(value);
    }
  }
  return false;
}

// The engine refuses to process `undefined` values, which can not be
// represented in JSON. Treat them the way ajv does: object properties that
// are `undefined` are considered absent, while `undefined` array items are
// invalid regardless of the schema. The paths of the latter are collected in
// `invalidPaths`. Numbers that aren't finite are validated as `null`, which
// is what they serialize to, so that `type: 'number'` rejects them like ajv
// does, and accepted entities stay valid once stored.
function normalizeUndefined(
  value: unknown,
  path: string,
  invalidPaths: string[],
  ancestors: Set<object> = new Set(),
): unknown {
  if (isNonFiniteNumber(value)) {
    return null;
  }
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  checkCycle(value, ancestors);
  ancestors.add(value);
  try {
    return normalizeObject(value, path, invalidPaths, ancestors);
  } finally {
    ancestors.delete(value);
  }
}

function normalizeObject(
  value: object,
  path: string,
  invalidPaths: string[],
  ancestors: Set<object>,
): unknown {
  if (Array.isArray(value)) {
    return value.map((item, index) => {
      if (item === undefined) {
        invalidPaths.push(`${path}/${index}`);
        return null;
      }
      return normalizeUndefined(
        item,
        `${path}/${index}`,
        invalidPaths,
        ancestors,
      );
    });
  }
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (item !== undefined) {
      // Plain assignment would treat a `__proto__` key as a prototype change
      Object.defineProperty(result, key, {
        value: normalizeUndefined(
          item,
          `${path}/${key.replace(/~/g, '~0').replace(/\//g, '~1')}`,
          invalidPaths,
          ancestors,
        ),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
  }
  return result;
}

// Copies a schema, translating any `nullable` keywords and `$ref` siblings
function withoutNullable(schema: object): Schema {
  const clone = cloneJson(schema);
  translateNullable(clone);
  return clone as Schema;
}

// Schemas are plain JSON, so this works without relying on `structuredClone`
function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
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

// The keywords that ajv knows about for draft-07, plus annotations
const KNOWN_KEYWORDS = new Set([
  '$comment',
  '$defs',
  '$id',
  '$ref',
  '$schema',
  'additionalItems',
  'additionalProperties',
  'allOf',
  'anyOf',
  'const',
  'contains',
  'contentEncoding',
  'contentMediaType',
  'default',
  'definitions',
  'dependencies',
  'deprecated',
  'description',
  'else',
  'enum',
  'examples',
  'exclusiveMaximum',
  'exclusiveMinimum',
  'format',
  'if',
  'items',
  'maxItems',
  'maxLength',
  'maxProperties',
  'maximum',
  'minItems',
  'minLength',
  'minProperties',
  'minimum',
  'multipleOf',
  'not',
  'nullable',
  'oneOf',
  'pattern',
  'patternProperties',
  'properties',
  'propertyNames',
  'readOnly',
  'required',
  'then',
  'title',
  'type',
  'uniqueItems',
  'writeOnly',
]);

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
  'patternProperties',
  'properties',
]);

/**
 * Throws for unknown keywords, which the engine would silently ignore. This
 * matches the strict mode of ajv, which catches misspelled keywords.
 */
function checkKnownKeywords(schema: unknown, path: string = '') {
  if (Array.isArray(schema)) {
    schema.forEach((item, index) =>
      checkKnownKeywords(item, `${path}/${index}`),
    );
    return;
  }
  if (!schema || typeof schema !== 'object') {
    return;
  }
  for (const [keyword, value] of Object.entries(schema)) {
    // ajv rejects all formats, since no format definitions are added to it
    if (keyword === 'format') {
      throw new TypeError(
        `Invalid JSON schema: unknown format ${JSON.stringify(value)} at path ${
          path || '<root>'
        }`,
      );
    }
    if (!KNOWN_KEYWORDS.has(keyword)) {
      throw new TypeError(
        `Invalid JSON schema: unknown keyword "${keyword}" at path ${
          path || '<root>'
        }`,
      );
    }
    if (
      SUBSCHEMA_KEYWORDS.has(keyword) ||
      SUBSCHEMA_LIST_KEYWORDS.has(keyword)
    ) {
      checkKnownKeywords(value, `${path}/${keyword}`);
    } else if (
      SUBSCHEMA_MAP_KEYWORDS.has(keyword) &&
      value &&
      typeof value === 'object'
    ) {
      for (const [name, subschema] of Object.entries(value)) {
        // Property dependencies are lists of names rather than schemas
        if (!Array.isArray(subschema)) {
          checkKnownKeywords(subschema, `${path}/${keyword}/${name}`);
        }
      }
    }
  }
}

/**
 * Replaces the `nullable` keyword, which ajv supports as an OpenAPI extension,
 * with the equivalent standard keywords. Modifies the schema in place.
 */
function translateNullable(schema: unknown) {
  if (Array.isArray(schema)) {
    schema.forEach(translateNullable);
    return;
  }
  if (!schema || typeof schema !== 'object') {
    return;
  }
  const node = schema as Record<string, unknown>;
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
      translateNullable(value);
    } else if (
      SUBSCHEMA_MAP_KEYWORDS.has(keyword) &&
      value &&
      typeof value === 'object'
    ) {
      for (const subschema of Object.values(value)) {
        if (!Array.isArray(subschema)) {
          translateNullable(subschema);
        }
      }
    }
  }
}

// Keywords that don't affect validation, so they can stay next to `$ref`
/**
 * Throws if any `$ref` in the schemas known to the validator can not be
 * resolved.
 */
function checkReferences(validator: Validator) {
  const lookup = (validator as unknown as { lookup: Record<string, unknown> })
    .lookup;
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
 * A schema engine based on `@cfworker/json-schema`, which interprets schemas
 * instead of generating code.
 */
export const cfworkerSchemaEngine: SchemaEngine = {
  compile({ schema, extraSchemas, allErrors }) {
    // The engine does not check schemas by itself, so reject malformed ones
    // up front, like ajv does
    // Schemas written in code may hold undefined values, which are not part
    // of the schema
    const plainSchema = cloneJson(schema);
    checkSchemaDialect(plainSchema);
    checkKnownKeywords(plainSchema);
    const schemaError = validateAgainstMetaSchema(plainSchema);
    if (schemaError) {
      throw new TypeError(
        `Invalid JSON schema, error at path ${
          schemaError.instancePath || '<root>'
        }: ${schemaError.message}`,
      );
    }

    // The engine annotates schemas while resolving references, so we make
    // sure to not touch the originals
    // sure to not touch the originals. The schemas are draft-07, but the engine
    // ignores all keywords next to a `$ref` in draft-07 mode, while ajv
    // applies them. Its 2019-09 mode applies them, and otherwise validates
    // draft-07 keywords the same way.
    const validator = new Validator(
      withoutNullable(plainSchema),
      '2019-09',
      !allErrors,
    );
    for (const extraSchema of extraSchemas) {
      const clone = withoutNullable(extraSchema);
      validator.addSchema(clone, clone.$id);
    }
    // The engine only resolves references when it reaches them, so check them
    // all up front, like ajv does
    checkReferences(validator);

    return data => {
      const invalidPaths = new Array<string>();
      let result;
      try {
        const input = needsNormalizing(data)
          ? normalizeUndefined(data, '', invalidPaths)
          : data;
        result = validator.validate(input);
      } catch (error) {
        // The engine throws for values that can not be represented in JSON,
        // such as functions; report those as a regular validation error
        return [
          {
            instancePath: '',
            keyword: 'type',
            message: error instanceof Error ? error.message : String(error),
          },
        ];
      }

      // Undefined array items are validated as null, which the schema may
      // allow, so they are always reported on top of any schema errors
      const errors = result.valid ? [] : convertErrors(result.errors);
      const reportedPaths = new Set(errors.map(e => e.instancePath));
      for (const instancePath of invalidPaths) {
        if (!reportedPaths.has(instancePath)) {
          reportedPaths.add(instancePath);
          errors.push({
            instancePath,
            keyword: 'type',
            message: 'Array items must not be undefined',
          });
        }
      }
      if (!result.valid && !errors.length) {
        // Such as for a `false` root schema
        errors.push({
          instancePath: '',
          keyword: 'false',
          message: 'Instance does not match the schema',
        });
      }
      return errors.length ? errors : undefined;
    };
  },
};

let metaSchemaValidator: Validator | undefined;

/**
 * Validates a schema against the JSON Schema draft-07 meta schema, returning
 * the first error if any.
 */
export function validateAgainstMetaSchema(
  schema: object,
): SchemaValidationError | undefined {
  if (!metaSchemaValidator) {
    metaSchemaValidator = new Validator(
      cloneJson(draft07MetaSchema) as Schema,
      '7',
      false,
    );
  }
  const result = metaSchemaValidator.validate(schema);
  return result.valid ? undefined : convertErrors(result.errors)[0];
}
