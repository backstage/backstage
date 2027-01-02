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
  type KeyboardEvent,
  ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
  const inputValueRef = useRef(selectedLabel);
  const lastCommittedRef = useRef(formData);
  const clearingOnBlurRef = useRef(false);
  const committedFromEmptyRef = useRef(false);

  useEffect(() => {
    lastCommittedRef.current = formData;
    inputValueRef.current = selectedLabel;
    setInputValue(selectedLabel);
  }, [formData, selectedLabel]);

  const commitValue = useCallback(
    (nextValue: string) => {
      if (lastCommittedRef.current !== nextValue) {
        lastCommittedRef.current = nextValue;
        onChange(nextValue);
      }
    },
    [onChange],
  );

  const handleInputChange = useCallback((value: string) => {
    clearingOnBlurRef.current = false;
    committedFromEmptyRef.current = false;
    inputValueRef.current = value;
    setInputValue(value);
  }, []);

  const handleSelectionChange = useCallback(
    (key: Key | null) => {
      if (key === null) {
        // A saved group outside the options has no selected key on blur.
        if (loading || (!selectedOption && inputValueRef.current)) {
          return;
        }
        inputValueRef.current = '';
        committedFromEmptyRef.current = false;
        setInputValue('');
        commitValue('');
        return;
      }

      if (clearingOnBlurRef.current) {
        clearingOnBlurRef.current = false;
        return;
      }

      const nextValue = String(key);
      const nextOption = buiOptions.find(option => option.value === nextValue);
      const nextLabel = nextOption?.label ?? nextValue;

      committedFromEmptyRef.current = inputValueRef.current === '';
      if (committedFromEmptyRef.current) {
        queueMicrotask(() => {
          committedFromEmptyRef.current = false;
        });
      }

      inputValueRef.current = nextLabel;
      setInputValue(nextLabel);
      commitValue(nextValue);
    },
    [buiOptions, commitValue, loading, selectedOption],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // React Aria commits the existing selectedKey on Tab while the menu is
      // open before blur fires; treat Tab on an emptied input as clearing.
      if (
        event.key === 'Tab' &&
        committedFromEmptyRef.current &&
        lastCommittedRef.current &&
        !event.currentTarget.getAttribute('aria-activedescendant')
      ) {
        committedFromEmptyRef.current = false;
        clearingOnBlurRef.current = true;
        queueMicrotask(() => {
          clearingOnBlurRef.current = false;
        });
        inputValueRef.current = '';
        setInputValue('');
        commitValue('');
        return;
      }

      committedFromEmptyRef.current = false;
    },
    [commitValue],
  );

  const handleBlur = useCallback(() => {
    committedFromEmptyRef.current = false;
    // React Aria reports the existing selectedKey on blur when both selectedKey
    // and inputValue are controlled; only an emptied input should clear it.
    if (inputValueRef.current === '' && lastCommittedRef.current) {
      clearingOnBlurRef.current = true;
      queueMicrotask(() => {
        clearingOnBlurRef.current = false;
      });
      setInputValue('');
      commitValue('');
    } else {
      inputValueRef.current = selectedLabel;
      setInputValue(selectedLabel);
    }
  }, [commitValue, selectedLabel]);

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
        <BuiAutocomplete
          id={idSchema?.$id}
          label={title}
          isRequired={required}
          isDisabled={isDisabled || isAutoSelected}
          selectedKey={selectedOption?.value ?? null}
          inputValue={inputValue}
          onInputChange={handleInputChange}
          onSelectionChange={handleSelectionChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          isLoading={loading}
          options={buiOptions}
          allowsCustomValue={false}
          isInvalid={rawErrors && rawErrors.length > 0}
        />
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
