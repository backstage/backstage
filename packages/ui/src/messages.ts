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

/**
 * Built-in Backstage UI messages keyed by component and message name.
 * @public
 */
export type BUIMessages = Record<
  | 'alert.loading'
  | 'button.loading'
  | 'buttonIcon.loading'
  | 'checkboxGroup.required'
  | 'combobox.noResults'
  | 'combobox.required'
  | 'datePicker.openCalendar'
  | 'datePicker.required'
  | 'dateRangePicker.openCalendar'
  | 'dateRangePicker.required'
  | 'dialog.close'
  | 'header.contentNavigation'
  | 'list.moreActions'
  | 'menu.noResults'
  | 'menu.search'
  | 'menu.searchPlaceholder'
  | 'metadataView.circular'
  | 'metadataView.false'
  | 'metadataView.true'
  | 'numberField.decrease'
  | 'numberField.increase'
  | 'numberField.required'
  | 'passwordField.hideValue'
  | 'passwordField.required'
  | 'passwordField.showValue'
  | 'pluginHeader.breadcrumbs'
  | 'pluginHeader.defaultTitle'
  | 'pluginHeader.showMoreBreadcrumbs'
  | 'radioGroup.required'
  | 'searchAutocomplete.noResults'
  | 'searchAutocomplete.noResultsAnnouncement'
  | 'searchAutocomplete.placeholder'
  | 'searchAutocomplete.searching'
  | 'searchAutocomplete.searchingPlaceholder'
  | 'searchField.placeholder'
  | 'searchField.required'
  | 'select.noResults'
  | 'select.placeholder'
  | 'select.required'
  | 'select.searchPlaceholder'
  | 'slider.required'
  | 'status.aborted'
  | 'status.danger'
  | 'status.pending'
  | 'status.running'
  | 'status.success'
  | 'status.warning'
  | 'table.dataTable'
  | 'table.error'
  | 'table.loading'
  | 'table.pageLoaded'
  | 'table.range'
  | 'table.rowSelection'
  | 'table.selectAll'
  | 'table.selectRow'
  | 'tablePagination.firstTablePage'
  | 'tablePagination.lastTablePage'
  | 'tablePagination.nextTablePage'
  | `tablePagination.${'items' | 'pageSize'}_${
      | 'zero'
      | 'one'
      | 'two'
      | 'few'
      | 'many'
      | 'other'}`
  | 'tablePagination.previousTablePage'
  | 'tablePagination.range'
  | 'tablePagination.selectTablePageSize'
  | 'tabs.toolbarTabs'
  | 'textAreaField.required'
  | 'textField.required',
  string
>;
