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

import {
  type Key,
  ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  errorApiRef,
  identityApiRef,
  useApi,
} from '@backstage/core-plugin-api';
import TextField from '@material-ui/core/TextField';
import { MyGroupsPickerProps, MyGroupsPickerSchema } from './schema';
import Autocomplete, {
  createFilterOptions,
} from '@material-ui/lab/Autocomplete';
import {
  catalogApiRef,
  EntityDisplayName,
  entityPresentationApiRef,
  EntityRefPresentationSnapshot,
} from '@backstage/plugin-catalog-react';
import { NotFoundError } from '@backstage/errors';
import useAsync from 'react-use/esm/useAsync';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { VirtualizedListbox } from '../VirtualizedListbox';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../../translation';
import {
  ScaffolderField,
  useScaffolderTheme,
} from '@backstage/plugin-scaffolder-react/alpha';
import { Autocomplete as BuiAutocomplete } from '../Autocomplete';

export { MyGroupsPickerSchema };

export const MyGroupsPicker = (props: MyGroupsPickerProps) => {
  const theme = useScaffolderTheme();
  const { t } = useTranslationRef(scaffolderTranslationRef);
  const {
    schema: {
      title = t('fields.myGroupsPicker.title'),
      description = t('fields.myGroupsPicker.description'),
    },
    required,
    rawErrors,
    onChange,
    formData,
    uiSchema,
    idSchema,
    errors,
  } = props;

  const identityApi = useApi(identityApiRef);
  const catalogApi = useApi(catalogApiRef);
  const errorApi = useApi(errorApiRef);
  const entityPresentationApi = useApi(entityPresentationApiRef);
  const isDisabled = uiSchema?.['ui:disabled'] ?? false;

  const { value: groups, loading } = useAsync(async () => {
    const { userEntityRef } = await identityApi.getBackstageIdentity();

    if (!userEntityRef) {
      errorApi.post(new NotFoundError('No user entity ref found'));
      return { catalogEntities: [], entityRefToPresentation: new Map() };
    }

    const items: Entity[] = [];
    for await (const batch of catalogApi.streamEntities({
      query: {},
      filter: {
        kind: 'Group',
        ['relations.hasMember']: [userEntityRef],
      },
    })) {
      items.push(...batch);
    }

    const entityRefToPresentation = new Map<
      string,
      EntityRefPresentationSnapshot
    >(
      await Promise.all(
        items.map(async item => {
          const presentation = await entityPresentationApi.forEntity(item)
            .promise;
          return [stringifyEntityRef(item), presentation] as [
            string,
            EntityRefPresentationSnapshot,
          ];
        }),
      ),
    );

    return { catalogEntities: items, entityRefToPresentation };
  });

  // MUI: update handler
  const updateChange = (_: ChangeEvent<{}>, value: Entity | null) => {
    onChange(value ? stringifyEntityRef(value) : '');
  };

  const selectedEntity =
    groups?.catalogEntities.find(e => stringifyEntityRef(e) === formData) ||
    null;

  // BUI: options
  const buiOptions = useMemo(
    () =>
      (groups?.catalogEntities || []).map(entity => {
        const entityRef = stringifyEntityRef(entity);
        const presentation = groups?.entityRefToPresentation.get(entityRef);
        return {
          value: entityRef,
          label: presentation?.primaryTitle || entityRef,
        };
      }),
    [groups],
  );

  const selectedOption = buiOptions.find(option => option.value === formData);
  const selectedLabel = selectedOption?.label ?? formData ?? '';
  const [inputValue, setInputValue] = useState(selectedLabel);

  useEffect(() => {
    setInputValue(selectedLabel);
  }, [formData, selectedLabel]);

  const handleSelectionChange = useCallback(
    (key: Key | null) => {
      if (key !== null && key !== formData) {
        onChange(String(key));
      }
    },
    [formData, onChange],
  );

  const handleBlur = () => {
    // React Aria can report a null selection while the groups are loading.
    // Only an emptied input should clear the saved group.
    if (inputValue === '' && formData) {
      onChange('');
    } else {
      setInputValue(selectedLabel);
    }
  };

  useEffect(() => {
    if (required && groups?.catalogEntities.length === 1 && !selectedEntity) {
      onChange(stringifyEntityRef(groups.catalogEntities[0]));
    }
  }, [groups, onChange, selectedEntity, required]);

  if (theme === 'bui') {
    const isAutoSelected = required && groups?.catalogEntities.length === 1;

    return (
      <ScaffolderField
        rawErrors={rawErrors}
        rawDescription={uiSchema['ui:description'] ?? description}
        required={required}
        disabled={isDisabled}
        errors={errors}
      >
        <div
          onKeyDownCapture={event => {
            // React Aria handles Escape on its input before it bubbles.
            if (event.key === 'Escape') {
              setInputValue(selectedLabel);
            }
          }}
        >
          <BuiAutocomplete
            id={idSchema?.$id}
            label={title}
            isRequired={required}
            isDisabled={isDisabled || isAutoSelected}
            value={selectedOption?.value ?? null}
            inputValue={inputValue}
            onInputChange={setInputValue}
            onChange={handleSelectionChange}
            onBlur={handleBlur}
            isLoading={loading}
            options={buiOptions}
            allowsCustomValue={false}
            isInvalid={rawErrors && rawErrors.length > 0}
          />
        </div>
      </ScaffolderField>
    );
  }

  return (
    <ScaffolderField
      rawErrors={rawErrors}
      rawDescription={uiSchema['ui:description'] ?? description}
      required={required}
      disabled={isDisabled}
      errors={errors}
    >
      <Autocomplete
        disabled={required && groups?.catalogEntities.length === 1}
        id="OwnershipEntityRefPicker-dropdown"
        options={groups?.catalogEntities || []}
        value={selectedEntity}
        loading={loading}
        onChange={updateChange}
        getOptionLabel={option =>
          groups?.entityRefToPresentation.get(stringifyEntityRef(option))
            ?.primaryTitle!
        }
        autoSelect
        renderInput={params => (
          <TextField
            {...params}
            label={title}
            margin="dense"
            FormHelperTextProps={{ margin: 'dense', style: { marginLeft: 0 } }}
            variant="outlined"
            required={required}
            InputProps={params.InputProps}
          />
        )}
        renderOption={option => <EntityDisplayName entityRef={option} />}
        filterOptions={createFilterOptions<Entity>({
          stringify: option =>
            groups?.entityRefToPresentation.get(stringifyEntityRef(option))
              ?.primaryTitle!,
        })}
        ListboxComponent={VirtualizedListbox}
      />
    </ScaffolderField>
  );
};
