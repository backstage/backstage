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

import { JSX, ReactNode, lazy, useEffect } from 'react';
import { appLanguageApiRef, errorApiRef, translationApiRef } from '../apis';
import { TranslationRefTuple } from '../translation/TranslationRef';
import { IconElement } from '../icons/types';
import { RouteRef } from '../routing';
import {
  getTitleTranslation,
  joinRoutePath,
  useAppHistoryLocation,
  useTranslatedTitles,
} from '@internal/frontend';
import {
  coreExtensionData,
  createExtensionBlueprint,
  createExtensionInput,
} from '../wiring';
import { ExtensionBoundary, PageLayout, Progress } from '../components';
import { usePageTrailEntry } from '@internal/frontend';
import { LegacyBreadcrumbEntry } from '../breadcrumbs/useBreadcrumbEntries';
import { useApi, useApiHolder } from '../apis/system';
import type { AppNode } from '../apis';
import {
  routeResolutionApiRef,
  RouteResolutionApi,
  type RouteResolutionMatch,
} from '../apis/definitions/RouteResolutionApi';
import { pluginHeaderActionsApiRef } from '../apis/definitions/PluginHeaderActionsApi';

import { optionalStringSchema } from '../schema/optionalStringSchema';
import { appHistoryApiRef, type AppHistoryApi } from '../routing/AppHistoryApi';
import type { AppLocation } from '../routing/AppLocation';

/**
 * One sub-page of a page, as the page itself sees it: a tab to show in the
 * chrome, and the content to render when that tab is the one selected.
 *
 * Deliberately not part of any public contract — sub-pages are ordinary routes
 * one level below the page, and nothing outside this blueprint needs to know
 * that the page is composed from them.
 */
interface PageSubPage {
  node: AppNode;
  /** The sub-page path exactly as its author wrote it, e.g. `overview`. */
  path: string;
  /** The sub-page's tab label, defaulting to {@link PageSubPage.path}. */
  label: string;
  titleTranslation?: TranslationRefTuple<undefined>;
  /** The sub-page's tab icon, if the author supplied one. */
  icon?: IconElement;
  /** The sub-page content, including its extension boundary. */
  element: ReactNode;
}

function resolveTitleLink(
  routeResolutionApi: RouteResolutionApi,
  routeRef: RouteRef | undefined,
): string | undefined {
  if (!routeRef) {
    return undefined;
  }
  try {
    return routeResolutionApi.resolve(routeRef)?.();
  } catch {
    // Route ref may require params not available in the current context
    return undefined;
  }
}

/** Parent-owned selection from the same matched branch as the app route. */
function PageContent(props: {
  subPages?: readonly PageSubPage[];
  pageMount?: RouteResolutionMatch;
  matches?: readonly RouteResolutionMatch[];
  history?: AppHistoryApi;
  location?: AppLocation;
  /**
   * The sub-page path that the page index redirects to. Left undefined when
   * the page has content of its own for its index route, i.e. a `loader`.
   */
  indexRedirectPath?: string;
  children?: ReactNode;
}) {
  const {
    subPages,
    pageMount,
    matches,
    history,
    location,
    indexRedirectPath,
    children,
  } = props;
  const selectedMatch = matches?.find(match =>
    subPages?.some(page => page.node === match.node),
  );
  const selected = subPages?.find(page => page.node === selectedMatch?.node);
  useEffect(() => {
    if (
      matches &&
      indexRedirectPath &&
      pageMount &&
      location &&
      location.pathname.replace(/\/$/, '') ===
        pageMount.basePath.replace(/\/$/, '')
    ) {
      const target = joinRoutePath(pageMount.basePath, indexRedirectPath);
      if (target !== pageMount.basePath) {
        history?.navigate(`${target}${location.search}${location.hash}`, {
          replace: true,
        });
      }
    }
  }, [matches, indexRedirectPath, pageMount, location, history]);
  return selected && selectedMatch ? (
    // The key makes sure that switching between sub-pages remounts the trail
    // entry and sub-page content, rather than reusing them while the previous
    // content is shown
    <SubPageTrailEntry
      key={selected.node.spec.id}
      node={selected.node}
      label={selected.label}
      href={selectedMatch.basePath}
    >
      {selected.element}
    </SubPageTrailEntry>
  ) : (
    <>{children}</>
  );
}

// The page owns the translated sub-page labels, so it also registers the
// breadcrumb and document title segment of the selected sub-page
function SubPageTrailEntry(props: {
  node: AppNode;
  label: string;
  href: string;
  children: ReactNode;
}) {
  const crumb = props.label
    ? { label: props.label, href: props.href }
    : undefined;
  usePageTrailEntry(props.node, 0, {
    crumb,
    title: props.label ? [props.label] : undefined,
    titleKind: 'default',
  });
  // Apps from before the page trail only know about breadcrumbs
  return (
    <LegacyBreadcrumbEntry entry={crumb}>
      {props.children}
    </LegacyBreadcrumbEntry>
  );
}

function PluginPageShell(props: {
  node: AppNode;
  title: string;
  titleTranslation?: TranslationRefTuple<undefined>;
  icon?: IconElement;
  noHeader?: boolean;
  subPages?: readonly PageSubPage[];
  /** Whether the page has its own content for its index route, i.e. a `loader`. */
  hasIndexContent?: boolean;
  titleRouteRef?: RouteRef;
  pluginId: string;
  children?: ReactNode;
}) {
  const {
    node,
    title,
    titleTranslation,
    icon,
    noHeader,
    subPages,
    hasIndexContent,
    titleRouteRef,
    pluginId,
    children,
  } = props;
  const titles = useTranslatedTitles({
    translationApi: useApi(translationApiRef),
    languageApi: useApi(appLanguageApiRef),
    errorApi: useApi(errorApiRef),
    selections: [
      titleTranslation,
      ...(subPages?.map(page => page.titleTranslation) ?? []),
    ],
  });
  const translatedSubPages = subPages?.map((page, index) => ({
    ...page,
    label: titles?.[index + 1] ?? page.label,
  }));
  const routeResolutionApi = useApi(routeResolutionApiRef);
  const titleLink = resolveTitleLink(routeResolutionApi, titleRouteRef);
  const history = useApiHolder().get(appHistoryApiRef);
  const location = useAppHistoryLocation(history);
  const mount =
    location &&
    routeResolutionApi
      .resolvePath({ pathname: location.pathname, node })
      .matches.at(-1);
  const matches =
    location &&
    routeResolutionApi.resolvePath({ pathname: location.pathname }).matches;
  // A page with its own index content keeps it at the index route; only a
  // page without one hands its index over to its first sub-page.
  const indexRedirectPath = hasIndexContent ? undefined : subPages?.[0]?.path;
  const tabs = mount &&
    translatedSubPages && [
      // The page's own content takes the first tab, but only when there are
      // sub-pages to show beside it; a loader page on its own keeps no tabs
      ...(hasIndexContent && translatedSubPages.length > 0
        ? [{ id: '', label: titles?.[0] ?? title, href: mount.basePath }]
        : []),
      ...translatedSubPages.map(({ path, label, icon: tabIcon }) => ({
        id: path,
        label,
        icon: tabIcon,
        href: joinRoutePath(mount.basePath, path),
      })),
    ];
  const headerActionsApi = useApi(pluginHeaderActionsApiRef);
  const headerActions = headerActionsApi.getPluginHeaderActions(pluginId);
  // The page's own breadcrumb is registered by the page layout, which can
  // also be used on its own
  const pageTitle = titles?.[0] ?? title;
  usePageTrailEntry(node, 0, {
    title: pageTitle ? [pageTitle] : undefined,
    titleKind: 'default',
  });

  if (!titles) {
    return <Progress />;
  }
  return (
    <PageLayout
      title={titles[0] ?? title}
      icon={icon}
      noHeader={noHeader}
      tabs={tabs}
      titleLink={titleLink}
      headerActions={headerActions}
    >
      <ExtensionBoundary node={node}>
        <PageContent
          subPages={translatedSubPages}
          pageMount={mount}
          matches={matches}
          history={history}
          location={location}
          indexRedirectPath={indexRedirectPath}
        >
          {children}
        </PageContent>
      </ExtensionBoundary>
    </PageLayout>
  );
}

/**
 * Creates extensions that are routable React page components.
 *
 * Existing pages retain implicit React Router v6 matches for compatibility.
 * Development warnings identify consumers of that fallback. Pages can migrate
 * independently by rendering an explicit adapter inside their lazily loaded component:
 *
 * ```tsx
 * PageBlueprint.make({
 *   params: {
 *     path: '/catalog',
 *     loader: () => import('./Page').then(m => <m.Page />),
 *   },
 * });
 * ```
 *
 * In the lazy component module:
 * ```tsx
 * import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';
 *
 * export const Page = () => (
 *   <ReactRouterV6PageRouter>
 *     <PageContent />
 *   </ReactRouterV6PageRouter>
 * );
 * ```
 *
 * Adapters are added rather than selected, so they nest: a sub-page written
 * with one routing library works under a page written with another, and
 * neither has to know about the other.
 *
 * Sub-pages attached to the `pages` input (e.g. via `SubPageBlueprint`) are
 * ordinary route-bearing extensions. The page renders the child selected by
 * the app's matched extension branch and redirects its index to the first
 * sub-page, unless the page declares a `loader`, in which case the loader's
 * content is shown at the index route and as the first tab alongside the
 * sub-pages. The app scopes each route-bearing extension's complete element
 * output to its matched ancestry, including its header. The page retains
 * ownership of its shell and child rendering.
 * The content has one extension boundary for plugin providers, analytics,
 * loading, and errors. The page header stays visible while content loads or
 * displays an error.
 *
 * @public
 */
export const PageBlueprint = createExtensionBlueprint({
  kind: 'page',
  attachTo: { id: 'app/routes', input: 'routes' },
  inputs: {
    pages: createExtensionInput([
      coreExtensionData.routePath,
      coreExtensionData.routeRef.optional(),
      coreExtensionData.reactElement,
      coreExtensionData.title.optional(),
      coreExtensionData.titleTranslation.optional(),
      coreExtensionData.icon.optional(),
    ]),
  },
  output: [
    coreExtensionData.routePath,
    coreExtensionData.reactElement,
    coreExtensionData.routeRef.optional(),
    coreExtensionData.title.optional(),
    coreExtensionData.titleTranslation.optional(),
    coreExtensionData.icon.optional(),
  ],
  configSchema: {
    path: optionalStringSchema,
    title: optionalStringSchema,
  },
  *factory(
    params: {
      path: string;
      /** A plain title or a message reference resolved using the translation API. */
      title?: string | TranslationRefTuple<undefined>;
      icon?: IconElement;
      loader?: () => Promise<JSX.Element>;
      routeRef?: RouteRef;
      /**
       * Hide the default plugin page header, making the page fill up all available space.
       */
      noHeader?: boolean;
    },
    { config, node, inputs, apis },
  ) {
    const translation = getTitleTranslation(params.title, config.title);
    const translationApi =
      translation && config.title === undefined
        ? apis.get(translationApiRef)
        : undefined;
    if (translation && config.title === undefined && !translationApi) {
      throw new Error(
        `Translation API (core.translation) is required to resolve title '${translation.ref.id}:${translation.key}'`,
      );
    }
    const title =
      config.title ??
      (typeof params.title === 'object'
        ? translationApi!
            .getTranslation<Record<string, string>>(params.title.ref)
            .t(params.title.key)
        : params.title);
    const icon = params.icon;
    const pluginId = node.spec.plugin.pluginId;
    const noHeader = params.noHeader ?? false;
    const resolvedTitle =
      title ?? node.spec.plugin.title ?? node.spec.plugin.pluginId;
    const resolvedIcon = icon ?? node.spec.plugin.icon;
    const titleRouteRef =
      (node.spec.plugin.routes as { root?: RouteRef }).root ?? params.routeRef;
    const routePath = config.path ?? params.path;
    const subPages = collectSubPages(inputs.pages);

    if (translation) {
      yield coreExtensionData.titleTranslation(translation);
    }
    yield coreExtensionData.routePath(routePath);
    yield coreExtensionData.reactElement(
      createPageElement({
        node,
        resolvedTitle,
        titleTranslation: translation,
        resolvedIcon,
        titleRouteRef,
        pluginId,
        noHeader,
        loader: params.loader,
        subPages,
      }),
    );
    if (params.routeRef) {
      yield coreExtensionData.routeRef(params.routeRef);
    }
    if (title) {
      yield coreExtensionData.title(title);
    }
    if (icon) {
      yield coreExtensionData.icon(icon);
    }
  },
});

/**
 * Reads the `pages` input into the shape the page itself works in.
 *
 * One pass serves both consumers: the page chrome (tabs) and content selection.
 */
function collectSubPages(
  pages: readonly {
    node: AppNode;
    get(ref: any): any;
  }[],
): PageSubPage[] {
  return pages.map(page => {
    const path = page.get(coreExtensionData.routePath);
    const label = page.get(coreExtensionData.title) || path;
    return {
      node: page.node,
      path,
      label,
      titleTranslation: page.get(coreExtensionData.titleTranslation),
      icon: page.get(coreExtensionData.icon),
      element: page.get(coreExtensionData.reactElement),
    };
  });
}

function createPageElement(options: {
  node: AppNode;
  resolvedTitle: string;
  titleTranslation?: TranslationRefTuple<undefined>;
  resolvedIcon?: IconElement;
  titleRouteRef?: RouteRef;
  pluginId: string;
  noHeader: boolean;
  loader?: () => Promise<JSX.Element>;
  subPages: readonly PageSubPage[];
}): JSX.Element {
  const {
    node,
    resolvedTitle,
    titleTranslation,
    resolvedIcon,
    titleRouteRef,
    pluginId,
    noHeader,
    loader,
    subPages,
  } = options;

  // The loader provides the content for the page's index route
  const hasIndexContent = loader !== undefined;

  const Content = loader
    ? lazy(() => loader().then(element => ({ default: () => element })))
    : undefined;

  return (
    <PluginPageShell
      node={node}
      title={resolvedTitle}
      titleTranslation={titleTranslation}
      icon={resolvedIcon}
      noHeader={noHeader}
      subPages={subPages}
      hasIndexContent={hasIndexContent}
      titleRouteRef={titleRouteRef}
      pluginId={pluginId}
    >
      {Content && <Content />}
    </PluginPageShell>
  );
}
