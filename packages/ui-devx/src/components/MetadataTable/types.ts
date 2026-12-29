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

import type { CSSProperties } from 'react';
import type { MarginProps } from '@backstage/ui';

/** Properties for {@link MetadataTable}.
 * @public
 */
export interface MetadataTableProps extends MarginProps {
  /** One row per key. Values may include nested objects, arrays and React elements. */
  data: Record<string, unknown>;
  /** Format keys at every level of the tree. Defaults to preserving each key. */
  formatKey?: (key: string) => string;
  /** Render nested objects and arrays as a tree (default) or YAML with original keys. */
  nestedFormat?: 'tree' | 'yaml';
  /** Additional CSS class for the table. */
  className?: string;
  /** Inline styles for the table. */
  style?: CSSProperties;
  /** Accessible name when the table has no visible heading. */
  'aria-label'?: string;
  /** IDs of elements that label the table. */
  'aria-labelledby'?: string;
}
