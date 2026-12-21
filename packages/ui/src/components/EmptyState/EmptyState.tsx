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

import { forwardRef, Ref } from 'react';
import { useDefinition } from '../../hooks/useDefinition';
import { Text } from '../Text';
import { EmptyStateDefinition } from './definition';
import type { EmptyStateProps } from './types';

/**
 * Explains why a view has no content and optionally offers a next step.
 *
 * @public
 */
export const EmptyState = forwardRef(
  (props: EmptyStateProps, ref: Ref<HTMLDivElement>) => {
    const { ownProps, restProps, dataAttributes, utilityStyle } = useDefinition(
      EmptyStateDefinition,
      props,
    );
    const { classes, title, description, icon, action, style } = ownProps;

    return (
      <div
        ref={ref}
        className={classes.root}
        style={{ ...style, ...utilityStyle }}
        {...dataAttributes}
        {...restProps}
      >
        <div className={classes.layout}>
          {icon && (
            <div className={classes.icon} aria-hidden="true">
              {icon}
            </div>
          )}
          <div className={classes.content}>
            <Text
              as="h2"
              weight="bold"
              variant="body-large"
              className={classes.title}
            >
              {title}
            </Text>
            {description != null && description !== false && (
              <Text
                as="p"
                variant="body-medium"
                color="secondary"
                className={classes.description}
              >
                {description}
              </Text>
            )}
            {action != null && action !== false && (
              <div className={classes.action}>{action}</div>
            )}
          </div>
        </div>
      </div>
    );
  },
);

EmptyState.displayName = 'EmptyState';
