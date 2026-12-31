/*
 * Copyright 2025 The Backstage Authors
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
  type MessageFunction,
  useBUIMessages,
  tablePaginationMessages,
} from '@internal/ui-messages';
import { useId } from 'react-aria';
import { Text } from '../Text';
import { ButtonIcon } from '../ButtonIcon';
import { Select } from '../Select';
import type { TablePaginationProps, PageSizeOption } from './types';
import { useDefinition } from '../../hooks/useDefinition';
import { defaultPageSizes, TablePaginationDefinition } from './definition';
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiSkipBackLine,
  RiSkipForwardLine,
} from '@remixicon/react';
import { useMemo } from 'react';

function getOptionValue(option: number | PageSizeOption): number {
  return typeof option === 'number' ? option : option.value;
}

function isNumberArray(
  options: number[] | PageSizeOption[],
): options is number[] {
  return options.length > 0 && typeof options[0] === 'number';
}

function normalizePageSizeOptions(
  msg: MessageFunction<typeof tablePaginationMessages.messages>,
  options: number[] | PageSizeOption[],
): PageSizeOption[] {
  if (isNumberArray(options)) {
    return options.map(value => ({
      label: msg('pageSize', { count: value }),
      value,
    }));
  }
  return options;
}

/**
 * Pagination controls for Table components with page navigation and size selection.
 *
 * @public
 */
export function TablePagination(props: TablePaginationProps) {
  const msg = useBUIMessages(tablePaginationMessages);
  const { ownProps } = useDefinition(TablePaginationDefinition, {
    ...props,
    pageSizeOptions: props.pageSizeOptions ?? defaultPageSizes,
  });
  const {
    classes,
    pageSize,
    pageSizeOptions,
    offset,
    totalCount,
    hasNextPage,
    hasPreviousPage,
    showFirstLastButtons,
    onFirstPage,
    onNextPage,
    onPreviousPage,
    onLastPage,
    onPageSizeChange,
    showPageSizeOptions,
    getLabel,
    showPaginationLabel,
  } = ownProps;

  const labelId = useId();
  const normalizedOptions = useMemo(
    () => normalizePageSizeOptions(msg, pageSizeOptions),
    [msg, pageSizeOptions],
  );

  const effectivePageSize = useMemo(() => {
    if (pageSizeOptions.length === 0) {
      return pageSize;
    }
    const isValid = pageSizeOptions.some(
      opt => getOptionValue(opt) === pageSize,
    );
    if (isValid) {
      return pageSize;
    }
    const firstValue = getOptionValue(pageSizeOptions[0]);
    console.warn(
      `TablePagination: pageSize ${pageSize} is not in pageSizeOptions, using ${firstValue} instead`,
    );
    return firstValue;
  }, [pageSize, pageSizeOptions]);

  const hasItems = totalCount !== undefined && totalCount !== 0;

  const showLabel = hasItems && showPaginationLabel !== false;

  let label;
  if (getLabel) {
    label = getLabel({ pageSize: effectivePageSize, offset, totalCount });
  } else if (showLabel) {
    label =
      offset === undefined
        ? msg('items', { count: totalCount })
        : msg('range', {
            from: offset + 1,
            to: Math.min(offset + effectivePageSize, totalCount),
            total: totalCount,
          });
  }

  return (
    <div
      className={classes.root}
      data-has-first-last={
        showFirstLastButtons && (onFirstPage || onLastPage) ? 'true' : undefined
      }
    >
      <div className={classes.left}>
        {showPageSizeOptions && normalizedOptions.length > 0 && (
          <Select
            name="pageSize"
            size="small"
            aria-label={msg('selectTablePageSize')}
            options={normalizedOptions.map(opt => ({
              label: opt.label,
              value: String(opt.value),
            }))}
            value={effectivePageSize.toString()}
            onChange={value => {
              const newPageSize = Number(value);
              onPageSizeChange?.(newPageSize);
            }}
            className={classes.select}
          />
        )}
      </div>
      <div className={classes.right}>
        {showLabel && (
          <Text as="p" variant="body-medium" id={labelId}>
            {label}
          </Text>
        )}
        {showFirstLastButtons && onFirstPage && (
          <ButtonIcon
            variant="secondary"
            size="small"
            onClick={onFirstPage}
            isDisabled={!hasPreviousPage}
            icon={<RiSkipBackLine />}
            aria-label={msg('firstTablePage')}
            aria-describedby={showLabel ? labelId : undefined}
          />
        )}
        <ButtonIcon
          variant="secondary"
          size="small"
          onClick={onPreviousPage}
          isDisabled={!hasPreviousPage}
          icon={<RiArrowLeftSLine />}
          aria-label={msg('previousTablePage')}
          aria-describedby={showLabel ? labelId : undefined}
        />
        <ButtonIcon
          variant="secondary"
          size="small"
          onClick={onNextPage}
          isDisabled={!hasNextPage}
          icon={<RiArrowRightSLine />}
          aria-label={msg('nextTablePage')}
          aria-describedby={showLabel ? labelId : undefined}
        />
        {showFirstLastButtons && onLastPage && (
          <ButtonIcon
            variant="secondary"
            size="small"
            onClick={onLastPage}
            isDisabled={!hasNextPage}
            icon={<RiSkipForwardLine />}
            aria-label={msg('lastTablePage')}
            aria-describedby={showLabel ? labelId : undefined}
          />
        )}
      </div>
    </div>
  );
}
