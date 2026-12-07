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
import {
  canExpand,
  FormContextType,
  getTemplate,
  getUiOptions,
  ObjectFieldTemplateProps,
  RJSFSchema,
  StrictRJSFSchema,
} from '@rjsf/utils';
import { Box } from '@backstage/ui';
import { ArrayItemProvider, useIsArrayItem } from './ArrayItemContext';

export default function ObjectFieldTemplate<
  T = any,
  S extends StrictRJSFSchema = RJSFSchema,
  F extends FormContextType = any,
>({
  description,
  title,
  properties,
  required,
  disabled,
  readonly,
  uiSchema,
  idSchema,
  schema,
  formData,
  onAddClick,
  registry,
}: ObjectFieldTemplateProps<T, S, F>) {
  const uiOptions = getUiOptions<T, S, F>(uiSchema);
  const TitleFieldTemplate = getTemplate<'TitleFieldTemplate', T, S, F>(
    'TitleFieldTemplate',
    registry,
    uiOptions,
  );
  const DescriptionFieldTemplate = getTemplate<
    'DescriptionFieldTemplate',
    T,
    S,
    F
  >('DescriptionFieldTemplate', registry, uiOptions);
  const {
    ButtonTemplates: { AddButton },
  } = registry.templates;

  const isArrayItem = useIsArrayItem();

  const isRoot = idSchema.$id === 'root';
  // Array items already get a header from their card, so skip their own heading.
  const showHeading = !isRoot && !isArrayItem;
  const hasTitle = showHeading && (uiOptions.title || title);
  const hasDescription =
    showHeading && (uiOptions.description || description);

  return (
    <Box>
      {hasTitle && (
        <TitleFieldTemplate
          id={`${idSchema.$id}__title`}
          title={(title || uiOptions.title) as string}
          required={required}
          schema={schema}
          uiSchema={uiSchema}
          registry={registry}
        />
      )}
      {hasDescription && (
        <DescriptionFieldTemplate
          id={`${idSchema.$id}__description`}
          description={uiOptions.description || description!}
          schema={schema}
          uiSchema={uiSchema}
          registry={registry}
        />
      )}
      <ArrayItemProvider value={false}>
        {properties.map(element => element.content)}
      </ArrayItemProvider>
      {canExpand<T, S, F>(schema, uiSchema, formData) && (
        <Box mt="3">
          <AddButton
            onClick={onAddClick(schema)}
            disabled={disabled || readonly}
            className="object-property-expand"
            uiSchema={uiSchema}
            registry={registry}
          />
        </Box>
      )}
    </Box>
  );
}
