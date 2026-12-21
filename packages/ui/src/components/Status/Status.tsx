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

import type { StatusProps } from './types';
import { forwardRef } from 'react';
import {
  RiAlertLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiForbidLine,
  RiLoader4Line,
  RiTimeLine,
} from '@remixicon/react';
import { useDefinition } from '../../hooks/useDefinition';
import { StatusDefinition } from './definition';

const icons = {
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
  pending: RiTimeLine,
  running: RiLoader4Line,
  aborted: RiForbidLine,
};

/**
 * An inline status icon with an optional label. Use `aria-hidden` when
 * adjacent text already conveys the same status.
 *
 * @public
 */
export const Status = forwardRef<HTMLSpanElement, StatusProps>((props, ref) => {
  const { ownProps, restProps, dataAttributes } = useDefinition(
    StatusDefinition,
    props,
  );
  const { classes, children, status } = ownProps;
  const Icon = icons[status];
  const iconOnly =
    children == null ||
    typeof children === 'boolean' ||
    (typeof children === 'string' && !children.trim());

  return (
    <span
      ref={ref}
      className={classes.root}
      role={iconOnly ? 'img' : undefined}
      aria-label={iconOnly ? status : undefined}
      {...dataAttributes}
      {...restProps}
    >
      <Icon className={classes.icon} aria-hidden="true" size="1em" />
      {children}
    </span>
  );
});
