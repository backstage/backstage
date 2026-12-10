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

type SchemaWithRoot = {
  schema: JsonObject;
  root: JsonObject;
};

type PropertyLookup = {
  declared: boolean;
  unrestricted: boolean;
  schemas: SchemaWithRoot[];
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

function expandSubschema(
  schema: JsonObject,
  root: JsonObject,
  ancestors = new Set<JsonObject>(),
): SchemaWithRoot[] {
  if (ancestors.has(schema)) {
    return [];
  }
  const next = new Set(ancestors).add(schema);
  const schemas: SchemaWithRoot[] = [{ schema, root }];

  if (typeof schema.$ref === 'string') {
    const target = resolveLocalRef(schema.$ref, root);
    if (target) {
      schemas.push(...expandSubschema(target, root, next));
    }
  }

  for (const keyword of ['allOf', 'oneOf', 'anyOf']) {
    const entries = schema[keyword];
    if (Array.isArray(entries)) {
      for (const entry of entries) {
        if (isObject(entry)) {
          schemas.push(...expandSubschema(entry, root, next));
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
      schemas.push(...expandSubschema(entry, root, next));
    }
  }

  return schemas;
}

function expandSchemas(
  entries: ReadonlyArray<SchemaWithRoot>,
): SchemaWithRoot[] {
  const expanded: SchemaWithRoot[] = [];
  for (const { schema, root } of entries) {
    expanded.push(...expandSubschema(schema, root));
  }
  return expanded;
}

function lookupProperty(
  expanded: ReadonlyArray<SchemaWithRoot>,
  key: string,
  allowAdditionalProperties = false,
): PropertyLookup {
  let declared = false;
  let unrestricted = false;
  const schemas: SchemaWithRoot[] = [];
  for (const { schema, root } of expanded) {
    if (isObject(schema.properties) && Object.hasOwn(schema.properties, key)) {
      const propSchema = schema.properties[key];
      if (propSchema !== false) {
        declared = true;
        if (propSchema === true) {
          unrestricted = true;
        } else if (isObject(propSchema)) {
          schemas.push({ schema: propSchema, root });
        }
      }
      continue;
    }

    if (allowAdditionalProperties) {
      if (schema.additionalProperties === true) {
        declared = true;
        unrestricted = true;
      } else if (isObject(schema.additionalProperties)) {
        declared = true;
        schemas.push({ schema: schema.additionalProperties, root });
      }
    }
  }
  return { declared, unrestricted, schemas };
}

function lookupArrayItem(
  expanded: ReadonlyArray<SchemaWithRoot>,
  index: number,
): PropertyLookup {
  let declared = false;
  let unrestricted = false;
  const schemas: SchemaWithRoot[] = [];
  for (const { schema, root } of expanded) {
    if (schema.items === undefined) {
      continue;
    }
    if (Array.isArray(schema.items)) {
      const target =
        index < schema.items.length
          ? schema.items[index]
          : schema.additionalItems;
      if (target !== undefined && target !== false) {
        declared = true;
        if (target === true) {
          unrestricted = true;
        } else if (isObject(target)) {
          schemas.push({ schema: target, root });
        }
      }
    } else if (schema.items !== false) {
      declared = true;
      if (schema.items === true) {
        unrestricted = true;
      } else if (isObject(schema.items)) {
        schemas.push({ schema: schema.items, root });
      }
    }
  }
  return { declared, unrestricted, schemas };
}

function hasNestedSchemaFields(
  expanded: ReadonlyArray<SchemaWithRoot>,
): boolean {
  return expanded.some(
    ({ schema }) =>
      (isObject(schema.properties) &&
        Object.keys(schema.properties).length > 0) ||
      schema.items !== undefined,
  );
}

function reconcileValue(
  current: JsonValue,
  next: JsonValue,
  stepSchemas: ReadonlyArray<SchemaWithRoot>,
  otherSchemas: ReadonlyArray<SchemaWithRoot>,
  otherUnrestricted = false,
): JsonValue {
  const stepExpanded = expandSchemas(stepSchemas);
  const otherExpanded = expandSchemas(otherSchemas);

  if (Array.isArray(current) && Array.isArray(next)) {
    return next.map((nextItem, index) => {
      if (index >= current.length) {
        return nextItem;
      }
      const currItem = current[index];
      const stepItem = lookupArrayItem(stepExpanded, index);
      const otherItem = lookupArrayItem(otherExpanded, index);
      const itemUnrestricted = otherUnrestricted || otherItem.unrestricted;
      if (
        (itemUnrestricted || otherItem.declared) &&
        ((isObject(currItem) && isObject(nextItem)) ||
          (Array.isArray(currItem) && Array.isArray(nextItem)))
      ) {
        return reconcileValue(
          currItem,
          nextItem,
          stepItem.schemas,
          otherItem.schemas,
          itemUnrestricted,
        );
      }
      return nextItem;
    });
  }

  if (isObject(current) && isObject(next)) {
    const result: JsonObject = {};

    for (const [key, currentValue] of Object.entries(current)) {
      const stepProp = lookupProperty(stepExpanded, key);
      const otherProp = lookupProperty(otherExpanded, key, true);
      const childOtherUnrestricted =
        otherUnrestricted || otherProp.unrestricted;

      if (Object.hasOwn(next, key)) {
        const nextValue = next[key];
        result[key] =
          (childOtherUnrestricted || otherProp.declared) &&
          ((isObject(currentValue) && isObject(nextValue)) ||
            (Array.isArray(currentValue) && Array.isArray(nextValue)))
            ? reconcileValue(
                currentValue,
                nextValue,
                stepProp.schemas,
                otherProp.schemas,
                childOtherUnrestricted,
              )
            : nextValue;
        continue;
      }

      if (!stepProp.declared) {
        result[key] = currentValue;
      } else if (childOtherUnrestricted) {
        result[key] = currentValue;
      } else if (otherProp.declared) {
        if (
          isObject(currentValue) &&
          hasNestedSchemaFields(expandSchemas(stepProp.schemas))
        ) {
          const merged = reconcileValue(
            currentValue,
            {},
            stepProp.schemas,
            otherProp.schemas,
            false,
          );
          if (isObject(merged) && Object.keys(merged).length > 0) {
            result[key] = merged;
          }
        } else if (
          Array.isArray(currentValue) &&
          hasNestedSchemaFields(expandSchemas(stepProp.schemas))
        ) {
          const stepItemExpanded = expandSchemas(stepProp.schemas);
          const otherItemExpanded = expandSchemas(otherProp.schemas);
          result[key] = currentValue.map((currItem, index) => {
            const stepItem = lookupArrayItem(stepItemExpanded, index);
            const otherItem = lookupArrayItem(otherItemExpanded, index);
            const itemUnrestricted = otherItem.unrestricted;
            if (
              (isObject(currItem) || Array.isArray(currItem)) &&
              (itemUnrestricted || otherItem.declared)
            ) {
              return itemUnrestricted
                ? currItem
                : reconcileValue(
                    currItem,
                    Array.isArray(currItem) ? [] : {},
                    stepItem.schemas,
                    otherItem.schemas,
                    false,
                  );
            }
            return currItem;
          });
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

  return next;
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
  return reconcileValue(
    current,
    next,
    [{ schema: stepSchema, root: stepSchema }],
    otherStepSchemas.map(schema => ({ schema, root: schema })),
  ) as Record<string, JsonValue>;
}
