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

import type { ReactElement, ReactNode, CSSProperties } from 'react';
import type { MarginProps } from '../../types';

/** @public */
export type EmptyStateOwnProps = {
  /** A short heading describing what's missing. */
  title: string;
  /** Inline content explaining why the view is empty or what to do next. */
  description?: ReactNode;
  /** A decorative icon displayed beside the heading. */
  icon?: ReactElement;
  /** An action such as a button to clear filters. */
  action?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/**
 * Properties for {@link EmptyState}
 *
 * @public
 */
export interface EmptyStateProps
  extends MarginProps,
    EmptyStateOwnProps,
    Omit<
      React.ComponentPropsWithoutRef<'div'>,
      keyof EmptyStateOwnProps | keyof MarginProps | 'children'
    > {}
