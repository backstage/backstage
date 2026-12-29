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

/** Properties for {@link StructuredMetadataTable}.
 * @public
 */
export interface StructuredMetadataTableProps
  extends React.TableHTMLAttributes<HTMLTableElement> {
  /** One row per key. Values may include nested objects, arrays and React elements. */
  metadata: Record<string, unknown>;
  /** Use compact row spacing. Defaults to true. */
  dense?: boolean;
  options?: {
    /** Format keys at every level. Defaults to Lodash startCase. */
    titleFormat?: (key: string) => string;
    /** Show nested objects and arrays as YAML using their original keys. */
    nestedValuesAsYaml?: boolean;
  };
}
