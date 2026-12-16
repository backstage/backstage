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

import { EntityFilterQuery } from '@backstage/catalog-client';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import {
  Button,
  ButtonIcon,
  DialogTrigger,
  List,
  ListRow,
  Popover,
  SearchField,
  Text,
} from '@backstage/ui';
import { RiCloseLine, RiSettings3Line } from '@remixicon/react';
import { useId, useMemo, useState } from 'react';
import {
  Collection,
  Dialog,
  GridListLoadMoreItem,
  Selection,
} from 'react-aria-components';
import { catalogReactTranslationRef } from '../../translation';
import { EntityDisplayName } from '../EntityDisplayName';
import { useEntitySelectionOptions } from './useEntitySelectionOptions';
import classes from './EntitySelectionPicker.module.css';

/**
 * Props for {@link EntitySelectionPicker}.
 *
 * @alpha
 */
export interface EntitySelectionPickerProps {
  label: string;
  description?: string;
  /** The refs of the selected entities. */
  value: string[];
  onChange: (value: string[]) => void;
  /** Whether one or several entities can be picked. Defaults to `single`. */
  selectionMode?: 'single' | 'multiple';
  /** Restricts the entities that can be picked. */
  catalogFilter?: EntityFilterQuery;
  isDisabled?: boolean;
}

/**
 * Lets the user pick one or more entities from the catalog.
 *
 * @remarks
 *
 * The selected entities are shown as a list. A button next to the label opens
 * a popover with a search field and the entities to pick from, so typing only
 * ever filters the options and is never taken as a value.
 *
 * @alpha
 */
export function EntitySelectionPicker(props: EntitySelectionPickerProps) {
  const {
    label,
    description,
    value,
    onChange,
    selectionMode = 'single',
    catalogFilter,
    isDisabled,
  } = props;
  const { t } = useTranslationRef(catalogReactTranslationRef);
  const labelId = useId();
  const [isOpen, setOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const options = useEntitySelectionOptions({
    filter: catalogFilter,
    searchText,
    enabled: isOpen,
  });

  const setIsOpen = (open: boolean) => {
    setOpen(open);
    if (!open) {
      setSearchText('');
    }
  };

  let emptyText: string = t('entitySelectionPicker.noResults');
  if (options.loadingState === 'loading') {
    emptyText = t('entitySelectionPicker.loading');
  } else if (options.loadingState === 'error') {
    emptyText = t('entitySelectionPicker.loadError');
  }

  // Entity refs are case insensitive. The list works with the refs of the
  // loaded entities, while the given refs are passed back as they were.
  const valueByLowerRef = useMemo(
    () => new Map(value.map(ref => [ref.toLowerCase(), ref])),
    [value],
  );
  const items = options.entities.map(toOption);
  const selectedKeys = new Set<string>(value);
  for (const item of items) {
    const ref = valueByLowerRef.get(item.id.toLowerCase());
    if (ref !== undefined) {
      selectedKeys.delete(ref);
      selectedKeys.add(item.id);
    }
  }

  const onSelectionChange = (keys: Selection) => {
    if (keys === 'all') {
      return;
    }
    // In multiple mode, keys of selected entities that aren't loaded are kept
    onChange(
      [...keys].map(key => {
        const ref = String(key);
        return valueByLowerRef.get(ref.toLowerCase()) ?? ref;
      }),
    );
    if (selectionMode === 'single') {
      setIsOpen(false);
    }
  };

  return (
    <div className={classes.root} role="group" aria-labelledby={labelId}>
      <div className={classes.header}>
        <Text id={labelId} as="span" weight="bold">
          {label}
        </Text>
        <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
          <Button
            variant="tertiary"
            size="small"
            iconEnd={<RiSettings3Line aria-hidden />}
            isDisabled={isDisabled}
            aria-label={t('entitySelectionPicker.editButtonAriaLabel', {
              label,
            })}
          >
            {t('entitySelectionPicker.editButton')}
          </Button>
          <Popover placement="bottom end" hideArrow>
            <Dialog aria-label={label} className={classes.dialog}>
              <SearchField
                aria-label={t('entitySelectionPicker.searchAriaLabel')}
                placeholder={t('entitySelectionPicker.searchPlaceholder')}
                value={searchText}
                onChange={setSearchText}
                // The dialog focuses itself, so move focus on to the search
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
              />
              <List
                aria-label={label}
                className={classes.options}
                selectionMode={selectionMode}
                // Picking the current entity again keeps it
                disallowEmptySelection={selectionMode === 'single'}
                selectedKeys={selectedKeys}
                onSelectionChange={onSelectionChange}
                renderEmptyState={() => (
                  <Text color="secondary" className={classes.status}>
                    {emptyText}
                  </Text>
                )}
              >
                <Collection items={items}>
                  {option => (
                    <ListRow
                      id={option.id}
                      textValue={option.title}
                      description={option.id}
                    >
                      {option.title}
                    </ListRow>
                  )}
                </Collection>
                {options.hasMore && options.loadingState !== 'error' && (
                  <GridListLoadMoreItem
                    onLoadMore={options.loadMore}
                    isLoading={options.loadingState === 'loadingMore'}
                  >
                    <Text color="secondary" className={classes.status}>
                      {t('entitySelectionPicker.loading')}
                    </Text>
                  </GridListLoadMoreItem>
                )}
              </List>
              {options.loadingState === 'error' && items.length > 0 && (
                <Text color="secondary" className={classes.status}>
                  {t('entitySelectionPicker.loadError')}
                </Text>
              )}
            </Dialog>
          </Popover>
        </DialogTrigger>
      </div>
      {description && (
        <Text variant="body-small" color="secondary">
          {description}
        </Text>
      )}
      {value.length > 0 ? (
        <ul className={classes.selection}>
          {value.map(ref => (
            <li key={ref} className={classes.selected}>
              <EntityDisplayName entityRef={ref} />
              <ButtonIcon
                variant="tertiary"
                size="small"
                icon={<RiCloseLine aria-hidden />}
                isDisabled={isDisabled}
                aria-label={t('entitySelectionPicker.removeAriaLabel', {
                  entityRef: ref,
                })}
                onPress={() => onChange(value.filter(v => v !== ref))}
              />
            </li>
          ))}
        </ul>
      ) : (
        <Text variant="body-small" color="secondary">
          {t('entitySelectionPicker.noneSelected')}
        </Text>
      )}
    </div>
  );
}

function toOption(entity: Entity) {
  const id = stringifyEntityRef(entity);
  const profile = entity.spec?.profile as { displayName?: string } | undefined;
  return {
    id,
    title:
      entity.metadata.title ?? profile?.displayName ?? entity.metadata.name,
  };
}
