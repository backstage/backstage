/*
 * Copyright 2020 The Backstage Authors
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
import {
  configApiRef,
  useAnalytics,
  useApi,
  useApiHolder,
  useApp,
} from '@backstage/core-plugin-api';
// eslint-disable-next-line no-restricted-imports
import MaterialLink, {
  LinkProps as MaterialLinkProps,
} from '@material-ui/core/Link';
import { makeStyles } from '@material-ui/core/styles';
import Typography from '@material-ui/core/Typography';
import classnames from 'classnames';
import { trimEnd } from 'lodash';
import {
  ReactNode,
  ReactElement,
  MouseEvent as ReactMouseEvent,
  ElementType,
  forwardRef,
} from 'react';
import {
  createRoutesFromChildren,
  Link as RouterLink,
  LinkProps as RouterLinkProps,
  Route,
} from 'react-router-dom';
import {
  createPath,
  isExternalTarget,
  sanitizeHref,
  useAppHistoryLocation,
} from '@internal/frontend';
import {
  appHistoryApiRef,
  useNavigation,
} from '@backstage/frontend-plugin-api';
import OpenInNew from '@material-ui/icons/OpenInNew';

export function isReactRouterBeta(): boolean {
  const [obj] = createRoutesFromChildren(<Route index element={<div />} />);
  return !obj.index;
}

/**
 * @public
 * @deprecated Use the replacement described in {@link Link} instead.
 * BUI components use their own props and styling contracts.
 */
export type LinkClassKey = 'visuallyHidden' | 'externalLink';

const useStyles = makeStyles(
  theme => ({
    visuallyHidden: {
      clip: 'rect(0 0 0 0)',
      clipPath: 'inset(50%)',
      overflow: 'hidden',
      position: 'absolute',
      userSelect: 'none',
      whiteSpace: 'nowrap',
      height: 1,
      width: 1,
    },
    externalLink: {
      position: 'relative',
    },
    externalLinkIcon: {
      verticalAlign: 'bottom',
      marginLeft: theme.spacing(0.5),
    },
  }),
  { name: 'Link' },
);

const ExternalLinkIcon = () => {
  const app = useApp();
  const Icon = app.getSystemIcon('externalLink') || OpenInNew;
  const classes = useStyles();
  return <Icon className={classes.externalLinkIcon} />;
};

export const isExternalUri = (uri: string) => /^([a-z+.-]+):/.test(uri);

// See https://github.com/facebook/react/blob/f0cf832e1d0c8544c36aa8b310960885a11a847c/packages/react-dom-bindings/src/shared/sanitizeURL.js
const scriptProtocolPattern =
  // eslint-disable-next-line no-control-regex
  /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;

// We install this globally in order to prevent javascript: URL XSS attacks via window.open
const originalWindowOpen = window.open as typeof window.open & {
  __backstage?: true;
};
if (originalWindowOpen && !originalWindowOpen.__backstage) {
  const newOpen = function open(
    this: Window,
    ...args: Parameters<typeof window.open>
  ) {
    const url = String(args[0]);
    if (scriptProtocolPattern.test(url)) {
      throw new Error(
        'Rejected window.open() with a javascript: URL as a security precaution',
      );
    }
    return originalWindowOpen.apply(this, args);
  };
  newOpen.__backstage = true;
  window.open = newOpen;
}

/**
 * @deprecated Use the replacement described in {@link Link} instead.
 * BUI components use their own props and styling contracts.
 */
export type LinkProps = Omit<MaterialLinkProps, 'to'> &
  Omit<RouterLinkProps, 'to'> & {
    to: string;
    component?: ElementType<any>;
    noTrack?: boolean;
    externalLinkIcon?: boolean;
  };

/**
 * Returns the app base url that could be empty if the Config API is not properly implemented.
 * The only cases there would be no Config API are in tests and in storybook stories, and in those cases, it's unlikely that callers would rely on this subpath behavior.
 */
const useBaseUrl = () => {
  try {
    const config = useApi(configApiRef);
    return config.getOptionalString('app.baseUrl');
  } catch {
    return undefined;
  }
};

/**
 * Get the app base path from the configured app baseUrl.
 * The returned path does not have a trailing slash.
 */
const useBasePath = () => {
  // baseUrl can be specified as just a path
  const base = 'http://sample.dev';
  const url = useBaseUrl() ?? '/';
  const { pathname } = new URL(url, base);
  return trimEnd(pathname, '/');
};

/** @deprecated Remove once we no longer support React Router v6 beta */
export const useResolvedPath = (uri: LinkProps['to']) => {
  let resolvedPath = String(uri);

  const basePath = useBasePath();
  const external = isExternalUri(resolvedPath);
  const startsWithBasePath = resolvedPath.startsWith(basePath);

  if (!external && !startsWithBasePath) {
    resolvedPath = basePath.concat(resolvedPath);
  }

  return resolvedPath;
};

/**
 * Given a react node, try to retrieve its text content.
 */
const getNodeText = (node: ReactNode): string => {
  // If the node is an array of children, recurse and join.
  if (node instanceof Array) {
    return node.map(getNodeText).join(' ').trim();
  }

  // If the node is a react element, recurse on its children.
  if (typeof node === 'object' && node) {
    return getNodeText((node as ReactElement)?.props?.children);
  }

  // Base case: the node is just text. Return it.
  if (['string', 'number'].includes(typeof node)) {
    return String(node);
  }

  // Base case: just return an empty string.
  return '';
};

/**
 * Unstyled link primitive which...
 * - Uses Backstage app history for internal links, with React Router fallback in the old frontend system.
 * - Captures link clicks as analytics events.
 */
export const UnstyledLink = forwardRef<any, Omit<LinkProps, 'variant'>>(
  ({ onClick, noTrack, externalLinkIcon, ...props }, ref) => {
    const classes = useStyles();
    const analytics = useAnalytics();
    const navigation = useNavigation();
    const appHistory = useApiHolder().get(appHistoryApiRef);
    const currentLocation = useAppHistoryLocation(appHistory);
    const hasAppHistory = Boolean(appHistory && currentLocation);

    // Adding the base path to URLs breaks react-router v6 stable, so we only
    // do it for beta. The react router version won't change at runtime so it is
    // fine to ignore the rules of hooks.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const to = isReactRouterBeta() ? useResolvedPath(props.to) : props.to;
    const linkText = getNodeText(props.children) || to;
    const external = hasAppHistory ? isExternalTarget(to) : isExternalUri(to);
    const newWindow = external && !!/^https?:/.exec(to);

    if (scriptProtocolPattern.test(to)) {
      throw new Error(
        'Link component rejected javascript: URL as a security precaution',
      );
    }

    const handleClick = (event: ReactMouseEvent<any, MouseEvent>) => {
      onClick?.(event);
      if (!noTrack) {
        analytics.captureEvent('click', linkText, { attributes: { to } });
      }
    };

    if (hasAppHistory && !external) {
      const {
        to: _to,
        replace,
        state,
        reloadDocument,
        relative: _relative,
        preventScrollReset: _preventScrollReset,
        viewTransition: _viewTransition,
        ...anchorProps
      } = props;
      const safeTo = sanitizeHref(to);
      const href = navigation.createHref(safeTo);
      return (
        <a
          {...anchorProps}
          ref={ref}
          href={href}
          onClick={event => {
            handleClick(event);
            if (
              event.defaultPrevented ||
              reloadDocument ||
              safeTo !== to ||
              event.button !== 0 ||
              event.metaKey ||
              event.altKey ||
              event.ctrlKey ||
              event.shiftKey ||
              (event.currentTarget.target &&
                event.currentTarget.target.toLowerCase() !== '_self') ||
              event.currentTarget.hasAttribute('download')
            ) {
              return;
            }
            event.preventDefault();
            navigation.navigate(to, {
              replace:
                replace ??
                href === navigation.createHref(createPath(currentLocation!)),
              state,
            });
          }}
        >
          {props.children}
        </a>
      );
    }

    return external ? (
      // External links
      <a
        {...(newWindow ? { target: '_blank', rel: 'noopener' } : {})}
        {...props}
        {...(props['aria-label']
          ? { 'aria-label': `${props['aria-label']}, Opens in a new window` }
          : {})}
        ref={ref}
        href={to}
        onClick={handleClick}
        className={classnames(classes.externalLink, props.className)}
      >
        {props.children}
        {externalLinkIcon && <ExternalLinkIcon />}
        <Typography component="span" className={classes.visuallyHidden}>
          , Opens in a new window
        </Typography>
      </a>
    ) : (
      // Interact with React Router for internal links
      <RouterLink {...props} ref={ref} to={to} onClick={handleClick} />
    );
  },
);

/**
 * Thin wrapper combining UnstyledLink with material-ui's Link component.
 * @deprecated Use `Link` from `@backstage/ui` instead. Rename `to` to `href`.
 * For external links, explicitly set `target` and `rel` and compose any
 * external-link icon and accessible new-window announcement you need.
 */
export const Link = forwardRef<any, LinkProps>((props, ref) => {
  return <MaterialLink {...props} ref={ref} component={UnstyledLink} />;
}) as (props: LinkProps) => JSX.Element;
