/*
 * Copyright 2022 The Backstage Authors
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
import { Suspense, useMemo } from 'react';
import { Progress } from '@backstage/core-components';
import { JsonObject, JsonValue } from '@backstage/types';
import { Draft07 as JSONSchema, JsonSchema } from 'json-schema-library';
import { ParsedTemplateSchema } from '../../hooks/useTemplateSchema';
import { ReviewStateContent, ReviewItem } from './ReviewStateContent';
import {
  isJsonObject,
  formatKey,
  findSchemaForKey,
  escapePointerSegment,
  unescapePointerSegment,
} from './util';

/**
 * The props for the {@link ReviewState} component.
 * @alpha
 */
export type ReviewStateProps = {
  schemas: ParsedTemplateSchema[];
  formState: JsonObject;
  /**
   * The complete form state, used to resolve conditional schemas such as
   * `dependencies` so that review masks still apply when `formState` has had
   * values removed. Defaults to `formState`.
   */
  schemaFormState?: JsonObject;
  /**
   * All parameter steps, including hidden ones. A field is masked on review
   * if any of these steps marks it as a password or secret, or sets a review
   * mask for it. Defaults to `schemas`.
   */
  maskSchemas?: Pick<ParsedTemplateSchema, 'mergedSchema'>[];
};

type MaskSchema = Pick<ParsedTemplateSchema, 'mergedSchema'>;

type CompiledStep = { source: MaskSchema; parsed: JSONSchema };

type ReviewOverride = { kind: 'hide' } | { kind: 'mask'; value: string };

function getReviewOverride(
  definition: JsonSchema | undefined,
  allowHide: boolean = true,
): ReviewOverride | undefined {
  const reviewOptions = definition?.['ui:backstage']?.review;
  if (reviewOptions?.mask) {
    return { kind: 'mask', value: reviewOptions.mask };
  }
  if (allowHide && reviewOptions?.show === false) {
    return { kind: 'hide' };
  }
  if (
    definition?.['ui:widget'] === 'password' ||
    definition?.['ui:field']?.toLowerCase() === 'secret'
  ) {
    return { kind: 'mask', value: '******' };
  }
  return undefined;
}

/**
 * Finds the review override for a field. The step that shows the field can
 * mask or hide it, and any other step can mask it.
 */
function findOverride(
  pointer: string,
  ownStep: CompiledStep | undefined,
  steps: CompiledStep[],
  formState: JsonObject,
): ReviewOverride | undefined {
  const ownOverride = getReviewOverride(
    ownStep?.parsed.getSchema({ pointer: `#/${pointer}`, data: formState }),
  );
  if (ownOverride) {
    return ownOverride;
  }
  for (const step of steps) {
    if (step === ownStep) {
      continue;
    }
    // Only masks apply across steps, another step can't hide a field. Hiding
    // is skipped here so that a secret that is also hidden is still masked.
    const override = getReviewOverride(
      step.parsed.getSchema({ pointer: `#/${pointer}`, data: formState }),
      false,
    );
    if (override) {
      return override;
    }
  }
  return undefined;
}

/**
 * Applies review masks and `show: false` to the items and fields nested in
 * an array or unexploded object, as these are rendered as a single value.
 */
function maskNestedValue(
  key: string,
  value: JsonValue,
  ownStep: CompiledStep | undefined,
  steps: CompiledStep[],
  formState: JsonObject,
): JsonValue {
  const maskChild = (
    pointer: string,
    child: JsonValue,
  ): JsonValue | undefined => {
    const override = findOverride(pointer, ownStep, steps, formState);
    if (override?.kind === 'hide') {
      return undefined;
    }
    if (override?.kind === 'mask') {
      return override.value;
    }
    return maskNestedValue(pointer, child, ownStep, steps, formState);
  };

  if (Array.isArray(value)) {
    return value.flatMap((item, index) => {
      const masked = maskChild(`${key}/${index}`, item);
      return masked === undefined ? [] : [masked];
    });
  }

  if (!isJsonObject(value)) {
    return value;
  }

  const entries: [string, JsonValue | undefined][] = [];
  for (const [nestedKey, nestedValue] of Object.entries(value)) {
    const pointer = `${key}/${escapePointerSegment(nestedKey)}`;
    const override = findOverride(pointer, ownStep, steps, formState);
    if (override?.kind === 'hide') {
      continue;
    }
    let displayValue: JsonValue | undefined;
    if (override?.kind === 'mask') {
      displayValue = override.value;
    } else if (nestedValue !== undefined) {
      displayValue = maskNestedValue(
        pointer,
        nestedValue,
        ownStep,
        steps,
        formState,
      );
    }
    entries.push([nestedKey, displayValue]);
  }
  return Object.fromEntries(entries);
}

function processSchema(
  key: string,
  value: JsonValue | undefined,
  ownStep: CompiledStep,
  steps: CompiledStep[],
  formState: JsonObject,
): ReviewItem[] {
  const definitionInSchema = ownStep.parsed.getSchema({
    pointer: `#/${key}`,
    data: formState,
  });

  const name =
    definitionInSchema?.['ui:backstage']?.review?.name ??
    definitionInSchema?.title ??
    formatKey(unescapePointerSegment(key));

  const item = (
    displayValue: JsonValue | undefined,
    masked = false,
  ): ReviewItem => ({
    path: `/${key}`,
    label: name,
    displayValue,
    presentation: masked ? 'masked' : 'value',
    fieldType: masked ? undefined : definitionInSchema?.['ui:field'],
  });

  const override = findOverride(key, ownStep, steps, formState);
  if (override?.kind === 'mask') {
    return [item(override.value, true)];
  }
  if (override?.kind === 'hide') {
    return [];
  }

  if (definitionInSchema) {
    const backstageReviewOptions = definitionInSchema['ui:backstage']?.review;

    if (definitionInSchema.enum && definitionInSchema.enumNames) {
      return [
        item(
          definitionInSchema.enumNames[
            definitionInSchema.enum.indexOf(value)
          ] || value,
        ),
      ];
    }

    if (backstageReviewOptions?.explode !== false && isJsonObject(value)) {
      // Recurse nested objects
      return Object.entries(value).flatMap(([nestedKey, nestedValue]) =>
        processSchema(
          `${key}/${escapePointerSegment(nestedKey)}`,
          nestedValue,
          ownStep,
          steps,
          formState,
        ),
      );
    }
  }

  if (Array.isArray(value) || isJsonObject(value)) {
    return [item(maskNestedValue(key, value, ownStep, steps, formState))];
  }

  return [item(value)];
}

/**
 * The component used by the {@link Stepper} to render the review step.
 * @alpha
 */
export const ReviewState = (props: ReviewStateProps) => {
  const schemaFormState = props.schemaFormState ?? props.formState;
  const maskSchemas = props.maskSchemas ?? props.schemas;
  const steps = useMemo(
    () =>
      maskSchemas.map(source => ({
        source,
        parsed: new JSONSchema(source.mergedSchema),
      })),
    [maskSchemas],
  );
  const { formState, schemas } = props;
  const items = useMemo<ReviewItem[]>(
    () =>
      Object.entries(formState).flatMap(([key, value]) => {
        const pointer = escapePointerSegment(key);
        const schema = findSchemaForKey(key, schemas, schemaFormState);
        if (schema) {
          const ownStep = steps.find(step => step.source === schema) ?? {
            source: schema,
            parsed: new JSONSchema(schema.mergedSchema),
          };
          return processSchema(pointer, value, ownStep, steps, schemaFormState);
        }
        const override = findOverride(
          pointer,
          undefined,
          steps,
          schemaFormState,
        );
        let displayValue: JsonValue | undefined;
        if (override?.kind === 'mask') {
          displayValue = override.value;
        } else if (value !== undefined) {
          displayValue = maskNestedValue(
            pointer,
            value,
            undefined,
            steps,
            schemaFormState,
          );
        }
        return [
          {
            path: `/${pointer}`,
            label: formatKey(key),
            displayValue,
            presentation: override?.kind === 'mask' ? 'masked' : 'value',
          },
        ];
      }),
    [formState, schemas, schemaFormState, steps],
  );
  return (
    <Suspense fallback={<Progress />}>
      <ReviewStateContent items={items} />
    </Suspense>
  );
};
