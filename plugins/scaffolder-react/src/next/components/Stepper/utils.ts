/*
 * Copyright 2023 The Backstage Authors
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
import type { JsonObject, JsonValue } from '@backstage/types';
import type { FieldValidation } from '@rjsf/utils';
import { FormValidation } from './createAsyncValidators';

function isFieldValidation(error: any): error is FieldValidation {
  return !!error && '__errors' in error;
}

export function hasErrors(errors?: FormValidation): boolean {
  if (!errors) {
    return false;
  }

  for (const error of Object.values(errors)) {
    if (isFieldValidation(error)) {
      if ((error.__errors ?? []).length > 0) {
        return true;
      }

      continue;
    }

    if (hasErrors(error)) {
      return true;
    }
  }

  return false;
}

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

type SchemaFieldPaths = {
  children: Map<string, SchemaFieldPaths>;
};

function resolveLocalRef(
  ref: string,
  root: JsonObject,
): JsonObject | undefined {
  if (!ref.startsWith('#')) {
    return undefined;
  }
  let pointer: string;
  try {
    pointer = decodeURIComponent(ref.slice(1));
  } catch {
    return undefined;
  }
  if (pointer && !pointer.startsWith('/')) {
    return undefined;
  }
  let target: unknown = root;
  for (const segment of pointer ? pointer.slice(1).split('/') : []) {
    const key = segment.replace(/~1/g, '/').replace(/~0/g, '~');
    target =
      target && typeof target === 'object' && Object.hasOwn(target, key)
        ? (target as JsonObject)[key]
        : undefined;
  }
  return isObject(target) ? target : undefined;
}

function expandSubschemas(
  schema: JsonObject,
  root: JsonObject,
  ancestors = new Set<JsonObject>(),
): JsonObject[] {
  if (ancestors.has(schema)) {
    return [];
  }
  const next = new Set(ancestors).add(schema);
  const schemas = [schema];

  if (typeof schema.$ref === 'string') {
    const target = resolveLocalRef(schema.$ref, root);
    if (target) {
      schemas.push(...expandSubschemas(target, root, next));
    }
  }

  for (const keyword of ['allOf', 'oneOf', 'anyOf']) {
    const entries = schema[keyword];
    if (Array.isArray(entries)) {
      for (const entry of entries) {
        if (isObject(entry)) {
          schemas.push(...expandSubschemas(entry, root, next));
        }
      }
    }
  }

  for (const entry of [
    schema.then,
    schema.else,
    ...(isObject(schema.dependencies)
      ? Object.values(schema.dependencies)
      : []),
    ...(isObject(schema.dependentSchemas)
      ? Object.values(schema.dependentSchemas)
      : []),
  ]) {
    if (isObject(entry)) {
      schemas.push(...expandSubschemas(entry, root, next));
    }
  }

  return schemas;
}

function mergeSchemaFieldPaths(
  target: SchemaFieldPaths,
  source: SchemaFieldPaths,
) {
  for (const [key, child] of source.children) {
    const existing = target.children.get(key);
    if (existing) {
      mergeSchemaFieldPaths(existing, child);
    } else {
      target.children.set(key, child);
    }
  }
}

function collectSchemaPaths(
  schema: JsonObject,
  root: JsonObject = schema,
): SchemaFieldPaths {
  const paths: SchemaFieldPaths = { children: new Map() };
  for (const part of expandSubschemas(schema, root)) {
    if (!isObject(part.properties)) {
      continue;
    }
    for (const [key, propSchema] of Object.entries(part.properties)) {
      const child = isObject(propSchema)
        ? collectSchemaPaths(propSchema, root)
        : { children: new Map() };
      const existing = paths.children.get(key);
      if (existing) {
        mergeSchemaFieldPaths(existing, child);
      } else {
        paths.children.set(key, child);
      }
    }
  }
  return paths;
}

function reconcileOmittedObject(
  current: JsonObject,
  next: JsonObject,
  stepPaths: SchemaFieldPaths | undefined,
  otherPaths: SchemaFieldPaths | undefined,
): JsonObject {
  const result: JsonObject = {};

  for (const [key, currentValue] of Object.entries(current)) {
    const stepChild = stepPaths?.children.get(key);
    const otherChild = otherPaths?.children.get(key);

    if (Object.hasOwn(next, key)) {
      const nextValue = next[key];
      result[key] =
        isObject(currentValue) && isObject(nextValue) && otherChild
          ? reconcileOmittedObject(
              currentValue,
              nextValue,
              stepChild,
              otherChild,
            )
          : nextValue;
      continue;
    }

    if (!stepChild) {
      result[key] = currentValue;
    } else if (otherChild) {
      if (isObject(currentValue) && stepChild.children.size > 0) {
        const merged = reconcileOmittedObject(
          currentValue,
          {},
          stepChild,
          otherChild,
        );
        if (Object.keys(merged).length > 0) {
          result[key] = merged;
        }
      } else {
        result[key] = currentValue;
      }
    }
  }

  for (const [key, nextValue] of Object.entries(next)) {
    if (!Object.hasOwn(current, key)) {
      result[key] = nextValue;
    }
  }

  return result;
}

/**
 * Merges `next` form data emitted for a single step back into the accumulated
 * multi-step `current` form state when RJSF's `omitExtraData` has filtered
 * inactive fields out of `next`. Fields owned by `stepSchema` that were omitted
 * from `next` are dropped (unless still owned by another visible step), while
 * fields from other steps are preserved.
 */
export function mergeOmittedStepFormData(
  current: Record<string, JsonValue>,
  next: Record<string, JsonValue>,
  stepSchema: JsonObject | undefined,
  otherStepSchemas: ReadonlyArray<JsonObject>,
): Record<string, JsonValue> {
  if (!stepSchema) {
    return { ...current, ...next };
  }
  const stepPaths = collectSchemaPaths(stepSchema, stepSchema);
  const otherPaths: SchemaFieldPaths = { children: new Map() };
  for (const otherSchema of otherStepSchemas) {
    mergeSchemaFieldPaths(
      otherPaths,
      collectSchemaPaths(otherSchema, otherSchema),
    );
  }
  return reconcileOmittedObject(current, next, stepPaths, otherPaths) as Record<
    string,
    JsonValue
  >;
}
