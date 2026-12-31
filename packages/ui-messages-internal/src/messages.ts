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

function createMessages<Id extends string, Key extends string>(
  id: Id,
  messages: Record<Key, string>,
) {
  return { id, messages };
}

export const alertMessages = /* @__PURE__ */ createMessages('alert', {
  loading: 'Loading',
});

export const buttonMessages = /* @__PURE__ */ createMessages('button', {
  loading: 'Loading',
});

export const buttonIconMessages = /* @__PURE__ */ createMessages('buttonIcon', {
  loading: 'Loading',
});

export const checkboxGroupMessages = /* @__PURE__ */ createMessages(
  'checkboxGroup',
  { required: 'Required' },
);

export const comboboxMessages = /* @__PURE__ */ createMessages('combobox', {
  required: 'Required',
  noResults: 'No results found.',
});

export const datePickerMessages = /* @__PURE__ */ createMessages('datePicker', {
  required: 'Required',
  openCalendar: 'Open calendar',
});

export const dateRangePickerMessages = /* @__PURE__ */ createMessages(
  'dateRangePicker',
  { required: 'Required', openCalendar: 'Open calendar' },
);

export const dialogMessages = /* @__PURE__ */ createMessages('dialog', {
  close: 'Close',
});

export const headerMessages = /* @__PURE__ */ createMessages('header', {
  contentNavigation: 'Content navigation',
});

export const listMessages = /* @__PURE__ */ createMessages('list', {
  moreActions: 'More actions',
});

export const menuMessages = /* @__PURE__ */ createMessages('menu', {
  noResults: 'No results found.',
  search: 'Search',
  searchPlaceholder: 'Search...',
});

export const metadataViewMessages = /* @__PURE__ */ createMessages(
  'metadataView',
  { circular: '[Circular]', true: 'true', false: 'false' },
);

export const numberFieldMessages = /* @__PURE__ */ createMessages(
  'numberField',
  { required: 'Required', decrease: 'Decrease', increase: 'Increase' },
);

export const passwordFieldMessages = /* @__PURE__ */ createMessages(
  'passwordField',
  { required: 'Required', hideValue: 'Hide value', showValue: 'Show value' },
);

export const pluginHeaderMessages = /* @__PURE__ */ createMessages(
  'pluginHeader',
  {
    defaultTitle: 'Your plugin',
    showMoreBreadcrumbs: 'Show more breadcrumbs',
    breadcrumbs: 'Breadcrumbs',
  },
);

export const radioGroupMessages = /* @__PURE__ */ createMessages('radioGroup', {
  required: 'Required',
});

export const searchAutocompleteMessages = /* @__PURE__ */ createMessages(
  'searchAutocomplete',
  {
    noResults: 'No results found.',
    placeholder: 'Search',
    searching: 'Searching',
    noResultsAnnouncement: 'No results found',
    searchingPlaceholder: 'Searching...',
  },
);

export const searchFieldMessages = /* @__PURE__ */ createMessages(
  'searchField',
  { placeholder: 'Search', required: 'Required' },
);

export const selectMessages = /* @__PURE__ */ createMessages('select', {
  placeholder: 'Select an option',
  required: 'Required',
  searchPlaceholder: 'Search...',
  noResults: 'No results found.',
});

export const sliderMessages = /* @__PURE__ */ createMessages('slider', {
  required: 'Required',
});

export const statusMessages = /* @__PURE__ */ createMessages('status', {
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  pending: 'pending',
  running: 'running',
  aborted: 'aborted',
});

export const tableMessages = /* @__PURE__ */ createMessages('table', {
  selectRow: 'Select row',
  loading: 'Loading table data.',
  pageLoaded: 'Table page loaded.',
  error: 'Error:',
  showing: 'Showing',
  to: 'to',
  of: 'of',
  rowSelection: 'Row selection',
  selectAll: 'Select all',
  dataTable: 'Data table',
});

export const tablePaginationMessages = /* @__PURE__ */ createMessages(
  'tablePagination',
  {
    selectTablePageSize: 'Select table page size',
    firstTablePage: 'First table page',
    previousTablePage: 'Previous table page',
    nextTablePage: 'Next table page',
    lastTablePage: 'Last table page',
    show: 'Show',
    results: 'results',
    items: 'items',
    of: 'of',
  },
);

export const tabsMessages = /* @__PURE__ */ createMessages('tabs', {
  toolbarTabs: 'Toolbar tabs',
});

export const textAreaFieldMessages = /* @__PURE__ */ createMessages(
  'textAreaField',
  { required: 'Required' },
);

export const textFieldMessages = /* @__PURE__ */ createMessages('textField', {
  required: 'Required',
});
