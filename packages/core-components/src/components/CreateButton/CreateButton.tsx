/*
 * Copyright 2021 The Backstage Authors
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

import Button from '@material-ui/core/Button';
import IconButton from '@material-ui/core/IconButton';
import useMediaQuery from '@material-ui/core/useMediaQuery';
import type { LinkProps } from 'react-router-dom';
import { createPath } from '@internal/frontend';
import { UnstyledLink } from '../Link/Link';
import AddCircleOutline from '@material-ui/icons/AddCircleOutline';
import { Theme } from '@material-ui/core/styles';

/**
 * Properties for {@link CreateButton}
 *
 * @public
 * @deprecated Use the replacement described in {@link CreateButton} instead.
 * BUI components use their own props and styling contracts.
 */
export type CreateButtonProps = {
  title: string;
} & Partial<Pick<LinkProps, 'to'>>;

/**
 * Responsive Button giving consistent UX for creation of different things
 *
 * @public
 * @deprecated Use `ButtonLink` from `@backstage/ui` with an `href` instead.
 * Compose responsive icon-only and text presentations if needed, preserving
 * an accessible label, and omit the link when there is no destination.
 */
export function CreateButton(props: CreateButtonProps) {
  const { title, to } = props;
  const isXSScreen = useMediaQuery<Theme>(theme =>
    theme.breakpoints.down('xs'),
  );

  if (!to) {
    return null;
  }

  return isXSScreen ? (
    <IconButton
      component={UnstyledLink}
      color="primary"
      title={title}
      size="small"
      to={
        typeof to === 'string'
          ? to
          : createPath({ ...to, pathname: to.pathname ?? '' })
      }
    >
      <AddCircleOutline />
    </IconButton>
  ) : (
    <Button
      component={UnstyledLink}
      variant="contained"
      color="primary"
      to={
        typeof to === 'string'
          ? to
          : createPath({ ...to, pathname: to.pathname ?? '' })
      }
    >
      {title}
    </Button>
  );
}
