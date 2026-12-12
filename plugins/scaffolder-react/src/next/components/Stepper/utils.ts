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

function collectTopLevelKeys(
  schema: JsonObject,
  root = schema,
  visited = new Set<JsonObject>(),
  keys = new Set<string>(),
): Set<string> {
  if (visited.has(schema)) {
    return keys;
  }
  visited.add(schema);

  if (typeof schema.$ref === 'string') {
    const target = resolveLocalRef(schema.$ref, root);
    if (target) {
      collectTopLevelKeys(target, root, visited, keys);
    }
  }

  if (isObject(schema.properties)) {
    for (const key of Object.keys(schema.properties)) {
      keys.add(key);
    }
  }

  for (const keyword of ['allOf', 'oneOf', 'anyOf'] as const) {
    const entries = schema[keyword];
    if (Array.isArray(entries)) {
      for (const entry of entries) {
        if (isObject(entry)) {
          collectTopLevelKeys(entry, root, visited, keys);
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
      collectTopLevelKeys(entry, root, visited, keys);
    }
  }

  return keys;
}

/**
 * Merges `next` form data emitted for a single step back into the accumulated
 * multi-step `current` form state when RJSF's `omitExtraData` has filtered
 * inactive fields out of `next`. Top-level keys declared by `stepSchema` that
 * were omitted from `next` are dropped (unless also declared by another
 * visible step), while keys from other steps are preserved.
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

  const stepKeys = collectTopLevelKeys(stepSchema);
  const otherKeys = new Set<string>();
  for (const schema of otherStepSchemas) {
    collectTopLevelKeys(schema, schema, new Set(), otherKeys);
  }

  const result: Record<string, JsonValue> = { ...current, ...next };
  for (const key of stepKeys) {
    if (!Object.hasOwn(next, key) && !otherKeys.has(key)) {
      delete result[key];
    }
  }
  return result;
}
