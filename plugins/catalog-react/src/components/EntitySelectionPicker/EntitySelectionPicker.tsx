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
import { parseEntityRef } from '@backstage/catalog-model';
import { EntityRefPresentationSnapshot } from '../../apis/EntityPresentationApi';
import {
  Badge,
  Button,
  ButtonIcon,
  Link,
  List,
  ListRow,
  Popover,
  SearchField,
  Text as BuiText,
  VisuallyHidden,
} from '@backstage/ui';
import { RiSettings3Line, RiCloseLine, RiLoader4Line } from '@remixicon/react';
import { ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Dialog, DialogTrigger, Heading } from 'react-aria-components';
import { useEntitySelectionOptions } from './useEntitySelectionOptions';
import {
  entityRefCandidates,
  matchesFilterIdentity,
} from './entityRefCandidates';
import { LoadingSentinel } from './LoadingSentinel';
import { useStableSelectionRows } from './useStableSelectionRows';
import {
  EntitySelectionOption,
  referenceLabel,
} from './entitySelectionOptions';
import classes from './EntitySelectionPicker.module.css';
import {
  TranslationFunction,
  useTranslationRef,
} from '@backstage/core-plugin-api/alpha';
import { catalogReactTranslationRef } from '../../translation';

/**
 * Props for {@link EntitySelectionPicker}.
 *
 * @alpha
 */
export type EntitySelectionPickerProps = {
  /** The label of the field. */
  label: string;
  /** The title of the popover where entities are picked. */
  popupTitle: string;
  /**
   * Renders the content of a selected entity. The content must not be
   * interactive, since links and selection controls are owned by the picker.
   */
  renderItem?: (item: EntitySelectionOption) => ReactNode;
  /** Whether the selected entities are shown as a list or inline. Defaults to `inline`. */
  itemLayout?: 'list' | 'inline';
  /**
   * Returns a link for a selected entity, if any. Supplied by the caller so
   * that links respect the routes of the surrounding app.
   */
  getItemHref?: (ref: string) => string | undefined;
  /** The refs of the selected entities. */
  value: string[];
  /** Called with the new refs when the selection changes. */
  onChange: (value: string[]) => void;
  /** Restricts the entities that can be picked. */
  catalogFilter?: EntityFilterQuery;
  /** The kind to assume when a typed reference has none. */
  defaultKind?: string;
  /** The namespace to assume when a typed reference has none. Defaults to `default`. */
  defaultNamespace?: string;
  /** Whether several entities can be picked. Defaults to `false`. */
  multiple?: boolean;
  /** Whether typed references to entities that are not in the catalog can be picked. */
  allowMissingEntities?: boolean;
  /** Disables the picker. */
  disabled?: boolean;
  /** The maximum number of entities that can be picked when `multiple` is set. */
  maxItems?: number;
  /**
   * When to call `onChange`. With `immediately`, every change in the popover
   * is applied right away. With `onClose`, changes are collected while the
   * popover is open and applied once when it closes, which suits filters
   * where each change triggers a reload. Defaults to `immediately`.
   */
  applyChanges?: 'immediately' | 'onClose';
  /** Content shown at the bottom of the popover, such as a related action. */
  footer?: ReactNode;
  /** Content shown in the popover when no entities match. */
  emptyState?: ReactNode;
};

/**
 * Lets the user pick one or more entities from the catalog.
 *
 * @remarks
 *
 * The selected entities are shown next to the label. A button opens a popover
 * with a search field and the entities to pick from, with the current selection
 * kept at the top. Typing only ever filters the options, unless it is a valid
 * entity reference.
 *
 * @alpha
 */

export function EntitySelectionPicker(props: EntitySelectionPickerProps) {
  const { t } = useTranslationRef(catalogReactTranslationRef);
  const {
    label,
    multiple = false,
    allowMissingEntities = false,
    disabled = false,
    applyChanges = 'immediately',
  } = props;
  const [open, setOpen] = useState(false);
  const triggerId = useId();
  const headingId = useId();
  // Changes collected while open, when they are applied on close
  const [draft, setDraft] = useState<string[]>();
  const currentValue = draft ?? props.value;
  const emitChange = (next: string[]) => {
    if (applyChanges === 'onClose' && open) setDraft(next);
    else props.onChange(next);
  };
  const searchRef = useRef<HTMLDivElement>(null);
  const focusSearch = (preventScroll = false) =>
    searchRef.current?.querySelector('input')?.focus({ preventScroll });
  const dialogRef = useRef<HTMLDivElement>(null);
  const value = useMemo(
    () =>
      Array.from(
        new Set(
          currentValue.map(ref => {
            return (
              entityRefCandidates(ref, {
                defaultKind: props.defaultKind,
                defaultNamespace: props.defaultNamespace,
              })[0] ?? ref
            );
          }),
        ),
      ),
    [currentValue, props.defaultKind, props.defaultNamespace],
  );
  const selectedEntityRefs = useMemo(
    () =>
      value.filter(ref => {
        try {
          parseEntityRef(ref);
          return true;
        } catch {
          return false;
        }
      }),
    [value],
  );
  const options = useEntitySelectionOptions({
    enabled: open && !disabled,
    catalogFilter: props.catalogFilter,
    defaultKind: props.defaultKind,
    defaultNamespace: props.defaultNamespace,
    allowMissingEntities,
    selectedEntityRefs,
  });
  const candidateRefs = entityRefCandidates(options.searchText, props);
  const selections = value.map(
    ref =>
      options.selectedOptions.find(row => row.ref === ref) ??
      options.snapshot.rows.find(row => row.ref === ref) ?? {
        ref,
        label: referenceLabel(ref),
        missing: true,
        // Until resolved, apply the same rule as for confirmed missing refs.
        unavailable: !(
          allowMissingEntities && fitsFilter(ref, props.catalogFilter)
        ),
      },
  );
  const stableRows = useStableSelectionRows({
    snapshot: options.snapshot,
    selections,
    open,
  });
  // Rows remembered under a previous filter must not stay selectable.
  const { filterKey } = options;
  const filterKeyRef = useRef(filterKey);
  useEffect(() => {
    if (filterKeyRef.current === filterKey) return;
    filterKeyRef.current = filterKey;
    if (open) stableRows.beginSession();
  });
  const setIsOpen = (next: boolean) => {
    if (next && !open && !disabled) stableRows.beginSession();
    setOpen(next && !disabled);
    if (!next) {
      options.setSearchText('');
      const changed =
        draft &&
        (draft.length !== props.value.length ||
          draft.some((ref, index) => ref !== props.value[index]));
      if (changed && !disabled) props.onChange(draft);
      setDraft(undefined);
    }
  };
  const { setSearchText } = options;
  useEffect(() => {
    if (disabled) {
      setOpen(false);
      setDraft(undefined);
      setSearchText('');
    }
  }, [disabled, setSearchText]);
  const atMax =
    multiple && props.maxItems !== undefined && value.length >= props.maxItems;
  const disabledKeys = stableRows.items
    .filter(
      row =>
        disabled || (!value.includes(row.ref) && (row.unavailable || atMax)),
    )
    .map(row => row.ref);
  const refreshing = options.loadingState === 'loading';

  return (
    <div className={classes.root} role="group" aria-labelledby={triggerId}>
      <DialogTrigger isOpen={open} onOpenChange={setIsOpen}>
        <Button
          variant="tertiary"
          size="small"
          className={classes.trigger}
          iconEnd={<RiSettings3Line aria-hidden="true" />}
          isDisabled={disabled}
          id={triggerId}
        >
          {label}
        </Button>
        <Popover className={classes.popover} placement="bottom start" hideArrow>
          <Dialog ref={dialogRef} className={classes.dialog}>
            <div
              onKeyDownCapture={event => {
                if (event.key === 'Escape') {
                  // Let an input method cancel its composition, but keep the
                  // overlay from treating that Escape as a dismissal.
                  if (event.nativeEvent.isComposing) {
                    event.stopPropagation();
                    return;
                  }
                  event.preventDefault();
                  event.stopPropagation();
                  setIsOpen(false);
                }
              }}
            >
              <Heading slot="title" id={headingId} className={classes.heading}>
                {props.popupTitle}
              </Heading>
              <>
                <div
                  onKeyDownCapture={event => {
                    if (event.nativeEvent.isComposing) return;
                    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
                      return;
                    // Interactive rows take actual focus so their remove
                    // buttons remain reachable, rather than virtual focus.
                    const enabledRows =
                      dialogRef.current?.querySelectorAll<HTMLElement>(
                        '[role="row"][tabindex]:not([aria-disabled="true"])',
                      );
                    const target =
                      event.key === 'ArrowDown'
                        ? enabledRows?.[0]
                        : enabledRows?.[enabledRows.length - 1];
                    if (target) {
                      event.preventDefault();
                      target.focus();
                    }
                  }}
                >
                  <SearchField
                    value={options.searchText}
                    onChange={options.setSearchText}
                    ref={searchRef}
                    className={classes.search}
                    aria-label={t('entitySelectionPicker.searchAriaLabel', {
                      label,
                    })}
                    placeholder={t('entitySelectionPicker.searchPlaceholder')}
                    icon={
                      refreshing ? (
                        <RiLoader4Line className={classes.spinner} />
                      ) : undefined
                    }
                    // Focus belongs in the search field when its dialog opens.
                    // eslint-disable-next-line jsx-a11y/no-autofocus
                    autoFocus
                  />
                </div>
                <List
                  className={classes.list}
                  aria-labelledby={headingId}
                  // Keep the list as React Aria's keyboard scroll root,
                  // with the sentinel outside its selectable collection.
                  render={listProps => (
                    <div {...listProps} aria-busy={refreshing}>
                      {listProps.children}
                      <LoadingSentinel
                        hasMore={
                          options.hasMore && !disabled && !options.loading
                        }
                        loading={options.loadingState === 'loadingMore'}
                        error={
                          options.loadingState === 'error' ||
                          options.loadMoreError
                        }
                        onLoadMore={options.loadMore}
                      />
                    </div>
                  )}
                  items={stableRows.items}
                  dependencies={[classes, disabled, emitChange, value]}
                  selectionMode={multiple ? 'multiple' : 'single'}
                  selectedKeys={value}
                  disabledKeys={disabledKeys}
                  onSelectionChange={keys => {
                    if (keys === 'all' || disabled) return;
                    const visibleRefs = new Set(
                      stableRows.items.map(row => row.ref),
                    );
                    const added = stableRows.items
                      .filter(
                        row => keys.has(row.ref) && !value.includes(row.ref),
                      )
                      .map(row => row.ref);
                    const next = multiple
                      ? [
                          ...value.filter(
                            ref => !visibleRefs.has(ref) || keys.has(ref),
                          ),
                          ...added,
                        ]
                      : Array.from(keys, String);
                    if (
                      multiple &&
                      added.length > 0 &&
                      props.maxItems !== undefined &&
                      next.length > props.maxItems
                    )
                      return;
                    if (multiple || !next.length) {
                      emitChange(next);
                      focusSearch(true);
                    } else {
                      // Closing applies the draft, so pass the pick along
                      props.onChange(next);
                      setDraft(undefined);
                      setOpen(false);
                      setSearchText('');
                    }
                  }}
                  renderEmptyState={() => {
                    if (options.loading || options.loadingState === 'error')
                      return null;
                    return (
                      <div className={classes.empty}>
                        {props.emptyState ??
                          t('entitySelectionPicker.noResults')}
                      </div>
                    );
                  }}
                >
                  {row => (
                    <ListRow
                      id={row.ref}
                      textValue={`${row.label} ${row.ref}`}
                      description={`${row.ref}${rowNote(row, t)}`}
                      customActions={
                        value.includes(row.ref) && (
                          <ButtonIcon
                            variant="tertiary"
                            size="small"
                            icon={<RiCloseLine aria-hidden="true" />}
                            isDisabled={disabled}
                            aria-label={t(
                              'entitySelectionPicker.removeAriaLabel',
                              {
                                name: row.label,
                              },
                            )}
                            onPress={() => {
                              emitChange(value.filter(ref => ref !== row.ref));
                              focusSearch(true);
                            }}
                          />
                        )
                      }
                    >
                      {row.presentation && !row.missing ? (
                        <EntityPresentation presentation={row.presentation} />
                      ) : (
                        row.label
                      )}
                    </ListRow>
                  )}
                </List>
                {(options.loadingState === 'error' ||
                  options.loadMoreError) && (
                  <div className={classes.retry}>
                    <Button
                      variant="tertiary"
                      size="small"
                      onPress={() => {
                        focusSearch();
                        if (options.loadingState === 'error') options.retry();
                        else options.loadMore();
                      }}
                    >
                      {t('entitySelectionPicker.loadErrorRetry')}
                    </Button>
                  </div>
                )}
              </>
              <VisuallyHidden role="status">
                {options.loading && t('entitySelectionPicker.loadingResults')}
                {(options.loadingState === 'error' || options.loadMoreError) &&
                  t('entitySelectionPicker.loadError')}
              </VisuallyHidden>
              <div role="status" className={classes.status}>
                {allowMissingEntities &&
                  options.searchText &&
                  !candidateRefs.length &&
                  ` ${t('entitySelectionPicker.missingReferenceHint')}`}
              </div>
              {props.footer && (
                <div className={classes.footerSlot}>{props.footer}</div>
              )}
              <div className={classes.footer}>
                <Button
                  variant="tertiary"
                  size="small"
                  isDisabled={disabled || value.length === 0}
                  onPress={() => {
                    emitChange([]);
                    focusSearch();
                  }}
                >
                  {t('entitySelectionPicker.clearSelection')}
                </Button>
                <Button
                  variant="tertiary"
                  size="small"
                  onPress={() => setIsOpen(false)}
                >
                  {t('entitySelectionPicker.done')}
                </Button>
              </div>
            </div>
          </Dialog>
        </Popover>
      </DialogTrigger>
      {selections.length ? (
        <ul
          className={classes.items}
          data-layout={props.itemLayout ?? 'inline'}
          aria-label={t('entitySelectionPicker.currentSelectionAriaLabel', {
            label,
          })}
        >
          {selections.map(item => {
            const href = item.missing
              ? undefined
              : props.getItemHref?.(item.ref);
            const defaultContent =
              item.presentation && !item.missing ? (
                <EntityPresentation presentation={item.presentation} />
              ) : (
                item.label
              );
            const content = props.renderItem ? (
              props.renderItem(item)
            ) : (
              <Badge size="small" className={classes.badge}>
                {defaultContent}
              </Badge>
            );
            return (
              <li key={item.ref} className={classes.item}>
                {href ? <Link href={href}>{content}</Link> : content}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={classes.detail}>
          {t('entitySelectionPicker.noneSelected')}
        </div>
      )}
    </div>
  );
}

function fitsFilter(ref: string, catalogFilter?: EntityFilterQuery) {
  try {
    return matchesFilterIdentity(ref, catalogFilter);
  } catch {
    return false;
  }
}

function rowNote(
  row: EntitySelectionOption,
  t: TranslationFunction<typeof catalogReactTranslationRef.T>,
) {
  if (row.missing && row.unavailable) {
    return ` · ${t('entitySelectionPicker.rowNotFound')}`;
  }
  if (row.missing) {
    return ` · ${t('entitySelectionPicker.rowReferenceOnly')}`;
  }
  if (row.unavailable) {
    return ` · ${t('entitySelectionPicker.rowNotMatching')}`;
  }
  return '';
}

/** Keep app-provided presentation, without depending on the MUI display component. */
function EntityPresentation({
  presentation,
}: {
  presentation: EntityRefPresentationSnapshot;
}) {
  const { primaryTitle, secondaryTitle, Icon } = presentation;
  return (
    <BuiText className={classes.presentation} title={secondaryTitle}>
      {Icon && <Icon fontSize="inherit" />}
      {primaryTitle}
    </BuiText>
  );
}
