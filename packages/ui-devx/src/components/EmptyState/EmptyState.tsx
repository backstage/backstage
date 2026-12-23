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

import { forwardRef } from 'react';
import { Box, Text } from '@backstage/ui';
import { createClassName } from '../../createClassName';
import { EmptyStateDefinition } from './definition';
import type { EmptyStateProps } from './types';
import styles from './EmptyState.module.css';

const getClassName = createClassName(EmptyStateDefinition.classNames, styles);

/**
 * Explains why a view has no content and optionally offers a next step.
 *
 * @public
 */
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ title, description, icon, action, className, ...restProps }, ref) => (
    <Box ref={ref} className={getClassName('root', className)} {...restProps}>
      <div className={getClassName('layout')}>
        {icon && (
          <div className={getClassName('icon')} aria-hidden="true">
            {icon}
          </div>
        )}
        <div className={getClassName('content')}>
          <Text
            as="h2"
            weight="bold"
            variant="body-large"
            className={getClassName('title')}
          >
            {title}
          </Text>
          {description !== undefined &&
            description !== null &&
            description !== false && (
              <Text
                as="p"
                variant="body-medium"
                color="secondary"
                className={getClassName('description')}
              >
                {description}
              </Text>
            )}
          {action !== undefined && action !== null && action !== false && (
            <div className={getClassName('action')}>{action}</div>
          )}
        </div>
      </div>
    </Box>
  ),
);

EmptyState.displayName = 'EmptyState';
