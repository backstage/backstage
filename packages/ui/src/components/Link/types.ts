/*
 * Copyright 2024 The Backstage Authors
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

import type { BUINavigationOptions } from '../../provider/BUINavigation';
import type {
  Breakpoint,
  TextColors,
  TextColorStatus,
  TextVariants,
  TextWeights,
} from '../../types';
import type { LinkProps as AriaLinkProps } from 'react-aria-components';
import type { ReactNode } from 'react';

/** @public */
export type LinkOwnProps = {
  noTrack?: boolean;
  variant?: TextVariants | Partial<Record<Breakpoint, TextVariants>>;
  weight?: TextWeights | Partial<Record<Breakpoint, TextWeights>>;
  color?:
    | TextColors
    | TextColorStatus
    | Partial<Record<Breakpoint, TextColors | TextColorStatus>>;
  truncate?: boolean;
  standalone?: boolean;
  /**
   * Controls whether the link is treated as leading outside of the
   * application. External links show an external link icon after the link
   * text and always open in a new tab with `rel="noopener noreferrer"`,
   * regardless of any `target` passed.
   *
   * - `'auto'` (default): external when `href` starts with `http://` or
   *   `https://`. Other schemes such as `mailto:` are not treated as external,
   *   since they usually open in another application.
   * - `'always'` or `true`: always external.
   * - `'no'` or `false`: never external.
   */
  external?: boolean | 'auto' | 'always' | 'no';
  title?: string;
  children?: ReactNode;
  className?: string;
};

/** @public */
export interface LinkProps
  extends Omit<
      AriaLinkProps,
      'children' | 'className' | 'render' | 'routerOptions'
    >,
    LinkOwnProps {
  /** Options passed to the router configured on BUIProvider. */
  routerOptions?: BUINavigationOptions;
}
