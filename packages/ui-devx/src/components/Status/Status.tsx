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

import { useBUIMessages, statusMessages } from '@internal/ui-messages';
import type { StatusProps } from './types';
import { Fragment, forwardRef, isValidElement, type ReactNode } from 'react';
import {
  RiAlertLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiForbidLine,
  RiLoader4Line,
  RiTimeLine,
} from '@remixicon/react';
import { useBgConsumer } from '@backstage/ui';
import { createClassName } from '../../createClassName';
import { StatusDefinition } from './definition';
import styles from './Status.module.css';

const getClassName = createClassName(StatusDefinition.classNames, styles);

const icons = {
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine,
  pending: RiTimeLine,
  running: RiLoader4Line,
  aborted: RiForbidLine,
};

function isEmptyLabel(children: ReactNode): boolean {
  if (Array.isArray(children)) {
    return children.every(isEmptyLabel);
  }
  if (
    isValidElement<{ children?: ReactNode }>(children) &&
    children.type === Fragment
  ) {
    return isEmptyLabel(children.props.children);
  }
  return (
    children === undefined ||
    children === null ||
    typeof children === 'boolean' ||
    (typeof children === 'string' && !children.trim())
  );
}

/**
 * An inline status icon with an optional label. Use `aria-hidden` when
 * adjacent text already conveys the same status.
 *
 * @public
 */
export const Status = forwardRef<HTMLSpanElement, StatusProps>((props, ref) => {
  const messages = useBUIMessages(statusMessages);
  const { children, status, className, ...restProps } = props;
  const { bg } = useBgConsumer();
  const Icon = icons[status];
  const iconOnly = isEmptyLabel(children);

  return (
    <span
      ref={ref}
      className={getClassName('root', className)}
      role={iconOnly ? 'img' : undefined}
      aria-label={iconOnly ? messages[status] : undefined}
      data-status={status}
      data-on-bg={bg}
      {...restProps}
    >
      <Icon className={getClassName('icon')} aria-hidden="true" size="1em" />
      {children}
    </span>
  );
});

Status.displayName = 'Status';
