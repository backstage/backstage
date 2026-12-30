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

import { useState } from 'react';
import {
  catalogApiRef,
  defaultEntityPresentation,
  entityPresentationApiRef,
} from '@backstage/plugin-catalog-react';
import useAsync from 'react-use/esm/useAsync';
import { useApi, useApiHolder } from '@backstage/core-plugin-api';
import { GroupEntity, stringifyEntityRef } from '@backstage/catalog-model';
import { Alert, Combobox, DialogTrigger, Popover } from '@backstage/ui';
import type { Key } from 'react-aria-components';
import { GroupListPickerButton } from './GroupListPickerButton';

/**
 * Props for {@link GroupListPicker}.
 *
 * @public
 */
export type GroupListPickerProps = {
  defaultValue?: string;
  placeholder?: string;
  groupTypes?: Array<string>;
  onChange: (value: GroupEntity | undefined) => void;
};

/** @public */
export const GroupListPicker = (props: GroupListPickerProps) => {
  const catalogApi = useApi(catalogApiRef);
  const apis = useApiHolder();
  const entityPresentationApi = apis.get(entityPresentationApiRef);

  const { onChange, groupTypes, placeholder = '', defaultValue = '' } = props;
  const [open, setOpen] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState(defaultValue);
  const [query, setQuery] = useState('');

  const {
    loading,
    error,
    value: groups,
  } = useAsync(async () => {
    const groupsList = await catalogApi.getEntities({
      filter: {
        kind: 'Group',
        'spec.type': groupTypes || [],
      },
    });

    return groupsList.items as GroupEntity[];
  }, [catalogApi, groupTypes]);

  const getLabel = (entity: GroupEntity) =>
    entityPresentationApi
      ? entityPresentationApi.forEntity(entity).snapshot.primaryTitle
      : defaultEntityPresentation(entity).primaryTitle;

  // One section per group type, sorted by type like the old grouped list.
  const sections = [...new Set(groups?.map(group => group.spec.type))]
    .sort((a, b) => a.localeCompare(b))
    .map(type => ({
      title: type,
      options: (groups ?? [])
        .filter(group => group.spec.type === type)
        .map(group => ({
          id: stringifyEntityRef(group),
          label: getLabel(group),
        })),
    }));

  const handleSelectionChange = (key: Key | null) => {
    const entity = groups?.find(group => stringifyEntityRef(group) === key);
    if (entity) {
      setSelectedLabel(getLabel(entity));
    }
    onChange(entity);
    setOpen(false);
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      setQuery('');
    }
  };

  if (error) {
    return (
      <Alert
        status="danger"
        icon
        role="alert"
        title="Failed to load groups"
        description={`${error.name}: ${error.message}`}
      />
    );
  }

  return (
    <DialogTrigger isOpen={open} onOpenChange={handleOpenChange}>
      <GroupListPickerButton group={selectedLabel} />
      <Popover placement="bottom start" hideArrow>
        <Combobox
          data-testid="group-list-picker-input"
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          aria-label={placeholder || 'Group'}
          placeholder={placeholder}
          options={sections}
          loading={{ state: loading ? 'loading' : 'idle' }}
          search={{ inputValue: query, onInputChange: setQuery }}
          onSelectionChange={handleSelectionChange}
          style={{ width: '300px' }}
        />
      </Popover>
    </DialogTrigger>
  );
};
