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

import type { MarginProps } from '@backstage/ui';

/**
 * Properties for {@link ErrorPanel}.
 *
 * @public
 */
export interface ErrorPanelProps
  extends MarginProps,
    React.ComponentPropsWithoutRef<'div'> {
  /** An error to inspect. A ResponseError also shows HTTP diagnostics. */
  error: Error;
  /** Summary shown when collapsed. Defaults to the error message. */
  title?: string;
  /** Initially show the details. Defaults to false. */
  defaultExpanded?: boolean;
  /** Additional content or actions displayed below the details. */
  children?: React.ReactNode;
}
