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

import type { ButtonIconProps } from '@backstage/ui';

/**
 * Properties for {@link CopyTextButton}.
 *
 * @public
 */
export interface CopyTextButtonProps
  extends Pick<ButtonIconProps, 'size' | 'variant'> {
  /** Text to write to the clipboard. */
  text: string;
  /** Accessible name of the button. Defaults to "Copy text". */
  'aria-label'?: string;
  /** Success message. Defaults to "Text copied to clipboard". */
  tooltipText?: string;
  /** Failure message. Defaults to "Copy failed". */
  errorTooltipText?: string;
  /** How long to display feedback in milliseconds. Defaults to 1000. */
  tooltipDelay?: number;
}
