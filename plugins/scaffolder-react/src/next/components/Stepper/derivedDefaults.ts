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
  filterHiddenStepValues,
  renderDefaultValue,
  resolveParameterSteps,
} from '@backstage/plugin-scaffolder-common/alpha';
import { JsonObject, JsonValue } from '@backstage/types';
import { type UiSchema } from '@rjsf/utils';
import { cloneDeep, isEqual } from 'lodash';
import {
  type ParsedTemplateSchema,
  type TemplateDefaultExpression,
} from '../../hooks/useTemplateSchema';
import { findSchemaNodeAtPath, isJsonObject } from '../../lib/schema';

export function serializeFieldPath(path: readonly string[]): string {
  return JSON.stringify(path);
}

export function getValueAtPath(
  source: Record<string, JsonValue> | undefined,
  path: readonly string[],
): JsonValue | undefined {
  let current: unknown = source;
  for (const segment of path) {
    if (!isJsonObject(current) || !Object.hasOwn(current, segment)) {
      return undefined;
    }
    current = current[segment];
  }
  return current as JsonValue | undefined;
}

export function setValueAtPath(
  target: Record<string, JsonValue>,
  path: readonly string[],
  value: JsonValue,
): void {
  if (path.length === 0) {
    return;
  }
  let current: JsonObject = target;
  for (let i = 0; i < path.length - 1; i++) {
    const segment = path[i];
    const existing = current[segment];
    if (!isJsonObject(existing)) {
      current[segment] = {};
    }
    current = current[segment] as JsonObject;
  }
  current[path[path.length - 1]] = value;
}

export function deleteValueAtPath(
  target: Record<string, JsonValue>,
  path: readonly string[],
): void {
  if (path.length === 0) {
    return;
  }
  const parents: Array<{ obj: JsonObject; key: string }> = [];
  let current: unknown = target;
  for (let i = 0; i < path.length - 1; i++) {
    const segment = path[i];
    if (!isJsonObject(current) || !Object.hasOwn(current, segment)) {
      return;
    }
    parents.push({ obj: current, key: segment });
    current = current[segment];
  }
  if (!isJsonObject(current)) {
    return;
  }
  const leaf = path[path.length - 1];
  if (!Object.hasOwn(current, leaf)) {
    return;
  }
  delete current[leaf];

  for (let i = parents.length - 1; i >= 0; i--) {
    const { obj, key } = parents[i];
    const child = obj[key];
    if (isJsonObject(child) && Object.keys(child).length === 0) {
      delete obj[key];
    } else {
      break;
    }
  }
}

export function getSchemaDefaultAtPath(
  schema: JsonObject | undefined,
  path: readonly string[],
): JsonValue | undefined {
  const node = findSchemaNodeAtPath(schema, path);
  if (!node || !Object.hasOwn(node, 'default')) {
    return undefined;
  }
  return node.default;
}

export function hasCustomFieldAtPath(
  uiSchema: UiSchema | undefined,
  path: readonly string[],
  customFieldNames: ReadonlySet<string>,
): boolean {
  let current: unknown = uiSchema;
  for (const segment of path) {
    if (!isJsonObject(current) || !Object.hasOwn(current, segment)) {
      return false;
    }
    current = current[segment];
  }
  if (!isJsonObject(current)) {
    return false;
  }
  const uiField = current['ui:field'];
  return (
    typeof uiField === 'function' ||
    (typeof uiField === 'string' && customFieldNames.has(uiField))
  );
}

export function collectInitialEditedFields(
  steps: readonly ParsedTemplateSchema[],
  initialState: Record<string, JsonValue>,
): Set<string> {
  const edited = new Set<string>();
  for (const step of steps) {
    for (const { path } of step.defaultExpressions ?? []) {
      if (getValueAtPath(initialState, path) !== undefined) {
        edited.add(serializeFieldPath(path));
      }
    }
  }
  return edited;
}

export function collectChangedDefaultFields(
  steps: readonly ParsedTemplateSchema[],
  prevState: Record<string, JsonValue>,
  nextState: Record<string, JsonValue>,
  activeStepSchema: JsonObject | undefined,
  editedFields: ReadonlySet<string>,
  options?: {
    activeStepUiSchema?: UiSchema;
    customFieldNames?: ReadonlySet<string>;
    interactedFieldIds?: ReadonlySet<string>;
    idPrefix?: string;
    idSeparator?: string;
  },
): Set<string> {
  const idPrefix = options?.idPrefix ?? 'root';
  const idSeparator = options?.idSeparator ?? '_';
  let updated: Set<string> | undefined;
  for (const step of steps) {
    for (const { path } of step.defaultExpressions ?? []) {
      const key = serializeFieldPath(path);
      if (editedFields.has(key) || updated?.has(key)) {
        continue;
      }
      const prevValue = getValueAtPath(prevState, path);
      const nextValue = getValueAtPath(nextState, path);
      if (isEqual(prevValue, nextValue)) {
        continue;
      }
      if (
        options?.customFieldNames &&
        options.interactedFieldIds &&
        hasCustomFieldAtPath(
          options.activeStepUiSchema,
          path,
          options.customFieldNames,
        )
      ) {
        const fieldId = [idPrefix, ...path].join(idSeparator);
        if (!options.interactedFieldIds.has(fieldId)) {
          continue;
        }
      }
      if (prevValue === undefined) {
        const staticDefault = getSchemaDefaultAtPath(activeStepSchema, path);
        if (staticDefault !== undefined && isEqual(nextValue, staticDefault)) {
          continue;
        }
      }
      if (!updated) {
        updated = new Set(editedFields);
      }
      updated.add(key);
    }
  }
  return updated ?? new Set(editedFields);
}

export function mergeFormDataIntoStepsState(
  current: Record<string, JsonValue>,
  incoming: Record<string, JsonValue>,
  steps: readonly ParsedTemplateSchema[],
  activeStepExpressions: readonly TemplateDefaultExpression[],
  editedFields: ReadonlySet<string>,
  derivedValues: ReadonlyMap<string, JsonValue>,
): Record<string, JsonValue> {
  const merged: Record<string, JsonValue> = cloneDeep({
    ...current,
    ...incoming,
  });

  for (const { path } of activeStepExpressions) {
    const key = serializeFieldPath(path);
    if (
      editedFields.has(key) &&
      getValueAtPath(incoming, path) === undefined &&
      getValueAtPath(merged, path) !== undefined
    ) {
      deleteValueAtPath(merged, path);
    }
  }

  for (const step of steps) {
    for (const { path } of step.defaultExpressions ?? []) {
      const key = serializeFieldPath(path);
      if (editedFields.has(key) || !derivedValues.has(key)) {
        continue;
      }
      const incomingValue = getValueAtPath(incoming, path);
      if (isEqual(incomingValue, derivedValues.get(key))) {
        const previousFallback = getValueAtPath(current, path);
        if (previousFallback !== undefined) {
          setValueAtPath(merged, path, cloneDeep(previousFallback));
        } else {
          deleteValueAtPath(merged, path);
        }
      }
    }
  }

  return merged;
}

export function resolveStepsWithDefaults(
  steps: readonly ParsedTemplateSchema[],
  stepsState: Record<string, JsonValue>,
  editedFields: ReadonlySet<string>,
): {
  visible: boolean[];
  visibleSteps: ParsedTemplateSchema[];
  formState: Record<string, JsonValue>;
  filteredFormState: Record<string, JsonValue>;
  derivedValues: Map<string, JsonValue>;
} {
  const derivedValues = new Map<string, JsonValue>();
  const hasDerivedDefaults = steps.some(
    step => step.defaultExpressions && step.defaultExpressions.length > 0,
  );
  if (!hasDerivedDefaults) {
    const resolved = resolveParameterSteps(
      stepsState,
      steps.map(step => ({ schema: step.mergedSchema, when: step.when })),
    );
    return {
      visible: resolved.visible,
      visibleSteps: steps.filter((_, index) => resolved.visible[index]),
      formState: stepsState,
      filteredFormState: resolved.values,
      derivedValues,
    };
  }

  const workingState: Record<string, JsonValue> = cloneDeep(stepsState);
  const resolvedSteps: Array<{ schema: JsonObject; visible: boolean }> = [];
  let anyHidden = false;

  for (const step of steps) {
    let visible = true;
    if (typeof step.when === 'string' || typeof step.when === 'boolean') {
      const conditionContext: Record<string, JsonValue> = anyHidden
        ? filterHiddenStepValues(workingState, resolvedSteps)
        : workingState;
      visible = resolveParameterSteps(conditionContext, [
        { schema: step.mergedSchema, when: step.when },
      ]).visible[0];
    }

    if (
      visible &&
      step.defaultExpressions &&
      step.defaultExpressions.length > 0
    ) {
      const unedited = step.defaultExpressions.filter(
        ({ path }) => !editedFields.has(serializeFieldPath(path)),
      );
      const fallbacks = new Map<string, JsonValue>();

      for (const { path } of unedited) {
        const key = serializeFieldPath(path);
        const existing = getValueAtPath(workingState, path);
        if (existing !== undefined) {
          fallbacks.set(key, existing);
        }
        deleteValueAtPath(workingState, path);
      }

      const evalContext: Record<string, JsonValue> = anyHidden
        ? filterHiddenStepValues(workingState, resolvedSteps)
        : workingState;

      // Resolve chained defaults regardless of declaration order within a step,
      // capped at unedited.length passes so cyclic expressions terminate.
      for (let pass = 0; pass < unedited.length; pass++) {
        let changed = false;
        for (const { path, expression } of unedited) {
          const rendered = renderDefaultValue(expression, evalContext);
          const current = getValueAtPath(workingState, path);
          if (rendered !== undefined) {
            if (!isEqual(current, rendered)) {
              setValueAtPath(workingState, path, rendered);
              if (evalContext !== workingState) {
                setValueAtPath(evalContext, path, rendered);
              }
              changed = true;
            }
          } else if (current !== undefined) {
            deleteValueAtPath(workingState, path);
            if (evalContext !== workingState) {
              deleteValueAtPath(evalContext, path);
            }
            changed = true;
          }
        }
        if (!changed) {
          break;
        }
      }

      for (const { path } of unedited) {
        const key = serializeFieldPath(path);
        const resolvedValue = getValueAtPath(workingState, path);
        if (resolvedValue !== undefined) {
          derivedValues.set(key, cloneDeep(resolvedValue));
        } else if (fallbacks.has(key)) {
          setValueAtPath(workingState, path, fallbacks.get(key)!);
        }
      }
    }

    resolvedSteps.push({ schema: step.mergedSchema, visible });
    anyHidden = anyHidden || !visible;
  }

  const filteredFormState = anyHidden
    ? filterHiddenStepValues(workingState, resolvedSteps)
    : workingState;

  return {
    visible: resolvedSteps.map(step => step.visible),
    visibleSteps: steps.filter((_, index) => resolvedSteps[index].visible),
    formState: workingState,
    filteredFormState,
    derivedValues,
  };
}
