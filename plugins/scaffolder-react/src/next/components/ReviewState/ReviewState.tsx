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
import { ReviewStateContent, ReviewItem } from './ReviewStateContent';
import { JsonObject, JsonValue } from '@backstage/types';
import { Draft07 as JSONSchema } from 'json-schema-library';
import { cloneDeep } from 'lodash';
import { ParsedTemplateSchema } from '../../hooks/useTemplateSchema';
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
};

function processSchema(
  key: string,
  value: JsonValue | undefined,
  schema: ParsedTemplateSchema,
  formState: JsonObject,
): ReviewItem[] {
  const parsedSchema = new JSONSchema(schema.mergedSchema);
  const definitionInSchema = parsedSchema.getSchema({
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
    // Detach objects and arrays from the state used by submission.
    displayValue: cloneDeep(displayValue),
    presentation: masked ? 'masked' : 'value',
    fieldType: masked ? undefined : definitionInSchema?.['ui:field'],
  });

  if (definitionInSchema) {
    const backstageReviewOptions = definitionInSchema['ui:backstage']?.review;
    if (backstageReviewOptions) {
      if (backstageReviewOptions.mask) {
        return [item(backstageReviewOptions.mask, true)];
      }
      if (backstageReviewOptions.show === false) {
        return [];
      }
    }

    if (
      definitionInSchema['ui:widget'] === 'password' ||
      definitionInSchema['ui:field']?.toLowerCase() === 'secret'
    ) {
      return [item('******', true)];
    }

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
          schema,
          formState,
        ),
      );
    }
  }

  return [item(value)];
}

/**
 * The component used by the {@link Stepper} to render the review step.
 * @alpha
 */
export const ReviewState = (props: ReviewStateProps) => {
  const schemaFormState = props.schemaFormState ?? props.formState;
  const { formState, schemas } = props;
  const items = useMemo<ReviewItem[]>(
    () =>
      Object.entries(formState).flatMap(([key, value]) => {
        const schema = findSchemaForKey(key, schemas, schemaFormState);
        return schema
          ? processSchema(
              escapePointerSegment(key),
              value,
              schema,
              schemaFormState,
            )
          : [
              {
                path: `/${escapePointerSegment(key)}`,
                label: formatKey(key),
                displayValue: cloneDeep(value),
                presentation: 'value' as const,
              },
            ];
      }),
    [formState, schemas, schemaFormState],
  );
  return (
    <Suspense fallback={<Progress />}>
      <ReviewStateContent items={items} />
    </Suspense>
  );
};
