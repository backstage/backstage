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

/** @public */
export interface PageSizeOption {
  label: string;
  value: number;
}

/** @public */
export type TablePaginationOwnProps = {
  /** The controlled number of rows displayed per page. */
  pageSize: number;
  /**
   * Numeric sizes use translated labels. Supply labeled options to customize
   * the text or an empty array to hide the selector.
   * @defaultValue `[5, 10, 20, 30, 40, 50]`
   */
  pageSizeOptions?: number[] | PageSizeOption[];
  offset?: number;
  totalCount?: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  /** Show first and last page controls when their handlers are provided. Defaults to false. */
  showFirstLastButtons?: boolean;
  onFirstPage?: () => void;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onLastPage?: () => void;
  onPageSizeChange?: (size: number) => void;
  showPageSizeOptions?: boolean;
  getLabel?: (params: {
    pageSize: number;
    offset?: number;
    totalCount?: number;
  }) => string;
  showPaginationLabel?: boolean;
};

/** @public */
export interface TablePaginationProps extends TablePaginationOwnProps {}
