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

import { forwardRef } from 'react';
import { mergeProps, useFocusRing, useLink, useObjectRef } from 'react-aria';
import { RiExternalLinkLine } from '@remixicon/react';
import clsx from 'clsx';
import type { LinkProps } from './types';
import {
  useDefinition,
  type UseDefinitionResult,
} from '../../hooks/useDefinition';
import { LinkDefinition } from './definition';
import { getNodeText } from '../../analytics/getNodeText';
import { BUIRoutingProvider } from '../../navigation/BUIRoutingProvider';

type LinkViewProps = {
  definitionResult: UseDefinitionResult<typeof LinkDefinition, LinkProps>;
  forwardedRef: React.ForwardedRef<HTMLAnchorElement>;
};

// The root class without the caller's `className`, so that the new tab link
// follows the typography, color and theme overrides of the link next to it.
const rootClassName = clsx(
  LinkDefinition.classNames.root,
  LinkDefinition.styles[LinkDefinition.classNames.root],
);

function LinkView({ definitionResult, forwardedRef }: LinkViewProps) {
  const { ownProps, restProps, dataAttributes, analytics } = definitionResult;
  const { classes, title, children, external } = ownProps;

  const linkRef = useObjectRef(forwardedRef);

  // React Aria Components' Link filters out the native title attribute.
  // Render the anchor explicitly so truncated links retain their browser tooltip.
  // RouterConfig belongs to applications. The host provider accepts BUI's
  // router-neutral options, so only the React Aria boundary needs this cast.
  const { linkProps } = useLink(
    restProps as Parameters<typeof useLink>[0],
    linkRef,
  );
  const { isFocusVisible, focusProps } = useFocusRing();
  const { isFocusVisible: isNewTabFocusVisible, focusProps: newTabFocusProps } =
    useFocusRing();

  const text =
    restProps['aria-label'] ??
    getNodeText(children) ??
    String(restProps.href ?? '');
  const captureClick = () => {
    analytics.captureEvent('click', text, {
      attributes: { to: String(restProps.href ?? '') },
    });
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    linkProps.onClick?.(e);
    captureClick();
  };

  const interactionProps = mergeProps(
    linkProps,
    focusProps,
  ) as React.AnchorHTMLAttributes<HTMLAnchorElement>;
  const {
    href: _restHref,
    routerOptions: _routerOptions,
    ...anchorProps
  } = restProps;
  const commonProps = {
    ...(anchorProps as React.AnchorHTMLAttributes<HTMLAnchorElement>),
    ...interactionProps,
    href: interactionProps.href ?? (restProps.href === '' ? '' : undefined),
    ...dataAttributes,
    ref: linkRef,
    title,
    className: classes.root,
    'data-focus-visible': isFocusVisible || undefined,
    onClick: handleClick,
    children,
  };

  if (!external) {
    return <a {...commonProps} />;
  }

  const icon = <RiExternalLinkLine className={classes.icon} aria-hidden />;

  // A link that already opens in a new tab only needs the icon as an
  // indicator, a second link would do the same thing.
  if (commonProps.target === '_blank') {
    return (
      <a {...commonProps}>
        {children}
        {icon}
      </a>
    );
  }

  return (
    <span className={classes.wrapper}>
      <a {...commonProps} />
      <a
        {...newTabFocusProps}
        className={rootClassName}
        data-variant={dataAttributes['data-variant']}
        data-weight={dataAttributes['data-weight']}
        data-color={dataAttributes['data-color']}
        data-focus-visible={isNewTabFocusVisible || undefined}
        href={commonProps.href}
        target="_blank"
        rel={commonProps.rel}
        aria-label={`Open ${text} in a new tab`}
        onClick={captureClick}
      >
        {icon}
      </a>
    </span>
  );
}

const EXTERNAL_HREF = /^https?:\/\//i;

/**
 * Resolves the `external` prop to a boolean, detecting `http://` and
 * `https://` destinations when set to `'auto'` or left undefined.
 */
function isExternalLink(
  external: LinkProps['external'],
  href: LinkProps['href'],
): boolean {
  if (external === true || external === 'always') {
    return true;
  }
  if (external === false || external === 'no') {
    return false;
  }
  return typeof href === 'string' && EXTERNAL_HREF.test(href);
}

/**
 * A styled anchor element that supports analytics event tracking on click.
 *
 * @remarks
 * Links to `http://` or `https://` destinations are treated as external by
 * default. External links get `rel="noreferrer noopener"` unless a `rel` is
 * passed, and show an external link icon that opens the destination in a new
 * tab. The link itself opens in the current tab, following
 * {@link https://www.w3.org/WAI/WCAG22/Techniques/general/G200 | WCAG technique G200}.
 * Pass `target="_blank"` to open it in a new tab instead. Use the `external`
 * prop to force (`'always'`) or suppress (`'no'`) the external treatment.
 *
 * @example
 * ```tsx
 * <Link href="https://backstage.io">Backstage website</Link>
 * <Link href="https://backstage.io" target="_blank">Opens in a new tab</Link>
 * <Link href="https://backstage.io" external="no">Plain link</Link>
 * ```
 *
 * @public
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>((props, ref) => {
  const isExternal = isExternalLink(props.external, props.href);
  const definitionResult = useDefinition(
    LinkDefinition,
    // The resolved boolean replaces the raw prop so the data attribute only
    // appears on links that are actually external. A `rel` from the caller,
    // including an empty one, replaces the default.
    isExternal
      ? { ...props, external: true, rel: props.rel ?? 'noreferrer noopener' }
      : { ...props, external: undefined },
  );

  return (
    <BUIRoutingProvider>
      <LinkView definitionResult={definitionResult} forwardedRef={ref} />
    </BUIRoutingProvider>
  );
});

Link.displayName = 'Link';
