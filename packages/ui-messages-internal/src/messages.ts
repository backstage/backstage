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

export const alertMessages = {
  id: 'alert',
  messages: { loading: 'Loading' },
} as const;

export const buttonMessages = {
  id: 'button',
  messages: { loading: 'Loading' },
} as const;

export const buttonIconMessages = {
  id: 'buttonIcon',
  messages: { loading: 'Loading' },
} as const;

export const checkboxGroupMessages = {
  id: 'checkboxGroup',
  messages: { required: 'Required' },
} as const;

export const comboboxMessages = {
  id: 'combobox',
  messages: {
    required: 'Required',
    noResults: 'No results found.',
  },
} as const;

export const datePickerMessages = {
  id: 'datePicker',
  messages: {
    required: 'Required',
    openCalendar: 'Open calendar',
  },
} as const;

export const dateRangePickerMessages = {
  id: 'dateRangePicker',
  messages: {
    required: 'Required',
    openCalendar: 'Open calendar',
  },
} as const;

export const dialogMessages = {
  id: 'dialog',
  messages: { close: 'Close' },
} as const;

export const headerMessages = {
  id: 'header',
  messages: { contentNavigation: 'Content navigation' },
} as const;

export const listMessages = {
  id: 'list',
  messages: { moreActions: 'More actions' },
} as const;

export const menuMessages = {
  id: 'menu',
  messages: {
    noResults: 'No results found.',
    search: 'Search',
    searchPlaceholder: 'Search...',
  },
} as const;

export const metadataViewMessages = {
  id: 'metadataView',
  messages: {
    circular: '[Circular]',
    true: 'true',
    false: 'false',
  },
} as const;

export const numberFieldMessages = {
  id: 'numberField',
  messages: {
    required: 'Required',
    decrease: 'Decrease',
    increase: 'Increase',
  },
} as const;

export const passwordFieldMessages = {
  id: 'passwordField',
  messages: {
    required: 'Required',
    hideValue: 'Hide value',
    showValue: 'Show value',
  },
} as const;

export const pluginHeaderMessages = {
  id: 'pluginHeader',
  messages: {
    defaultTitle: 'Your plugin',
    showMoreBreadcrumbs: 'Show more breadcrumbs',
    breadcrumbs: 'Breadcrumbs',
  },
} as const;

export const radioGroupMessages = {
  id: 'radioGroup',
  messages: { required: 'Required' },
} as const;

export const searchAutocompleteMessages = {
  id: 'searchAutocomplete',
  messages: {
    noResults: 'No results found.',
    placeholder: 'Search',
    searching: 'Searching',
    noResultsAnnouncement: 'No results found',
    searchingPlaceholder: 'Searching...',
  },
} as const;

export const searchFieldMessages = {
  id: 'searchField',
  messages: {
    placeholder: 'Search',
    required: 'Required',
  },
} as const;

export const selectMessages = {
  id: 'select',
  messages: {
    placeholder: 'Select an option',
    required: 'Required',
    searchPlaceholder: 'Search...',
    noResults: 'No results found.',
  },
} as const;

export const sliderMessages = {
  id: 'slider',
  messages: { required: 'Required' },
} as const;

export const statusMessages = {
  id: 'status',
  messages: {
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    pending: 'pending',
    running: 'running',
    aborted: 'aborted',
  },
} as const;

export const tableMessages = {
  id: 'table',
  messages: {
    selectRow: 'Select row',
    loading: 'Loading table data.',
    pageLoaded: 'Table page loaded.',
    error: 'Error:',
    range: 'Showing {{from}} to {{to}} of {{total}}',
    rowSelection: 'Row selection',
    selectAll: 'Select all',
    dataTable: 'Data table',
  },
} as const;

export const tablePaginationMessages = {
  id: 'tablePagination',
  messages: {
    selectTablePageSize: 'Select table page size',
    firstTablePage: 'First table page',
    previousTablePage: 'Previous table page',
    nextTablePage: 'Next table page',
    lastTablePage: 'Last table page',
    pageSize: {
      one: 'Show {{count}} result',
      other: 'Show {{count}} results',
    },
    items: {
      one: '{{count}} item',
      other: '{{count}} items',
    },
    range: '{{from}} - {{to}} of {{total}}',
  },
} as const;

export const tabsMessages = {
  id: 'tabs',
  messages: { toolbarTabs: 'Toolbar tabs' },
} as const;

export const textAreaFieldMessages = {
  id: 'textAreaField',
  messages: { required: 'Required' },
} as const;

export const textFieldMessages = {
  id: 'textField',
  messages: { required: 'Required' },
} as const;
