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

import { FieldValidation } from '@rjsf/utils';
import type { JsonObject, JsonValue } from '@backstage/types';
import { ApiHolder } from '@backstage/core-plugin-api';
import {
  Draft07 as JSONSchema,
  JsonError,
  JsonSchema,
} from 'json-schema-library';
import { createFieldValidation, extractSchemaFromStep } from '../../lib';
import {
  CustomFieldValidator,
  FieldExtensionUiSchema,
} from '@backstage/plugin-scaffolder-react';
import { isObject } from './utils';

/** @alpha */
export type FormValidation = {
  [name: string]: FieldValidation | FormValidation;
};

const isJsonError = (
  value: JsonError | JsonSchema,
): value is { type: 'error'; message: string } =>
  'type' in value && value.type === 'error';

/** @alpha */
export const createAsyncValidators = (
  rootSchema: JsonObject,
  validators: Record<
    string,
    undefined | CustomFieldValidator<unknown, unknown>
  >,
  context: {
    apiHolder: ApiHolder;
  },
) => {
  async function validate(
    formData: JsonObject,
    pathPrefix: string = '#',
    current: JsonObject = formData,
  ): Promise<FormValidation> {
    const parsedSchema = new JSONSchema(rootSchema);
    const formValidation: FormValidation = {};

    const validateForm = async (
      validatorName: string,
      key: string,
      value: JsonValue | undefined,
      schema: JsonObject,
      uiSchema: FieldExtensionUiSchema<unknown, unknown>,
      target: FormValidation = formValidation,
    ) => {
      const validator = validators[validatorName];
      if (validator) {
        const fieldValidation = createFieldValidation();
        try {
          await validator(value, fieldValidation, {
            ...context,
            formData,
            schema,
            uiSchema,
          });
        } catch (ex) {
          fieldValidation.addError(ex.message);
        }
        target[key] = fieldValidation;
      }
    };

    for (const [key, value] of Object.entries(current)) {
      const pointer = `${pathPrefix}/${key}`;
      const definitionInSchema = parsedSchema.getSchema({
        pointer,
        data: formData,
      });

      if (!definitionInSchema) {
        continue;
      }

      if (isJsonError(definitionInSchema)) {
        throw new Error(definitionInSchema.message);
      }

      const { schema, uiSchema } = extractSchemaFromStep(
        definitionInSchema as JsonObject,
      );

      const hasItems = definitionInSchema && definitionInSchema.items;

      const doValidateItem = async (
        propValue: JsonObject,
        itemSchema: JsonObject,
        itemUiSchema: FieldExtensionUiSchema<unknown, unknown>,
      ) => {
        await validateForm(
          propValue['ui:field'] as string,
          key,
          value,
          itemSchema,
          itemUiSchema,
        );
      };

      const doValidate = async (propValue: JsonObject) => {
        if ('ui:field' in propValue) {
          const { schema: itemsSchema, uiSchema: itemsUiSchema } =
            extractSchemaFromStep(definitionInSchema.items);
          await doValidateItem(propValue, itemsSchema, itemsUiSchema);
        }
      };

      const doValidateDependency = async (
        propValue: JsonObject,
        itemsValidation: FormValidation,
      ) => {
        const { schema: itemsSchema, uiSchema: itemsUiSchema } =
          extractSchemaFromStep(propValue);
        await doValidateItem(propValue, itemsSchema, itemsUiSchema);

        const iterable = Array.isArray(value) ? value : [value];
        for (const [index, item] of iterable.entries()) {
          if (item && isObject(item)) {
            const itemValidation = (itemsValidation[index] ??=
              {}) as FormValidation;
            const keys = Object.keys(item);
            for (const k of keys) {
              if (itemsUiSchema[k] && 'ui:field' in itemsUiSchema[k]) {
                await validateForm(
                  itemsUiSchema[k]['ui:field'],
                  k,
                  item[k],
                  itemsSchema,
                  itemsUiSchema,
                  itemValidation,
                );
              }
            }
          }
        }
      };

      if ('ui:field' in definitionInSchema) {
        await doValidateItem(definitionInSchema, schema, uiSchema);
      } else if (hasItems && 'ui:field' in definitionInSchema.items) {
        await doValidate(definitionInSchema.items);
      } else if (hasItems && definitionInSchema.items.type === 'object') {
        const { schema: itemsSchema, uiSchema: itemsUiSchema } =
          extractSchemaFromStep(definitionInSchema.items);

        const properties = (definitionInSchema.items.properties ??
          {}) as Record<string, JsonObject>;
        const items = Array.isArray(value) ? value : [];
        const itemsValidation: FormValidation = {};

        for (const [index, item] of items.entries()) {
          if (!isObject(item)) {
            continue;
          }

          const itemValidation: FormValidation = {};
          for (const propName of Object.keys(item)) {
            const propValue = properties[propName];
            if (propValue === undefined || !('ui:field' in propValue)) {
              continue;
            }
            await validateForm(
              propValue['ui:field'] as string,
              propName,
              item[propName],
              (itemsSchema.properties as Record<string, JsonObject>)[propName],
              (itemsUiSchema as Record<string, JsonObject>)[propName],
              itemValidation,
            );
          }
          itemsValidation[index] = itemValidation;
        }

        formValidation[key] = itemsValidation;

        const dependencies = (definitionInSchema.items?.dependencies ??
          []) as JsonObject[];
        for (const [, propValue] of Object.entries(dependencies)) {
          await doValidateDependency(propValue, itemsValidation);
        }
      } else if (isObject(value)) {
        formValidation[key] = await validate(formData, pointer, value);
      }
    }

    return formValidation;
  }

  return async (formData: JsonObject) => {
    return await validate(formData);
  };
};
