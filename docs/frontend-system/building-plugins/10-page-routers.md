---
id: page-routers
title: Choose a Router for a Page
sidebar_label: Page Routers
description: Render a page with React Router v6, React Router v7 or TanStack Router
---

Most pages need no router at all. `useRouteRef`, `useRouteRefParams` and
`useAppHref` from `@backstage/frontend-plugin-api` answer from the framework's own
routing. They work on every page, whichever library it uses and on pages that
use none. Try them before reaching for anything else on this page.

Framework path targets must start with `/`, excluding the deployment basename.
Use route refs to generate paths without hardcoding where a plugin is mounted.
Empty, query-only, and hash-only targets keep the current pathname; external URLs remain
supported. Relative paths such as `details`, `.` and `../edit` require a page
router. BUI controls inside a page router use that library's relative semantics at
the control's route scope. App-absolute paths and route-ref destinations work
across plugins through both BUI and the library's own navigation APIs.

Existing new frontend system pages retain implicit React Router v6 routing, including relative BUI links resolved at each control's route scope. An explicit page router overrides this compatibility navigation context. Framework hooks such as `useAppHref` and `useAppNavigate` still require app-absolute paths.
Route parameters, relative links and nested routes continue to work without
an immediate migration. In development, native React Router APIs and
path-relative BUI links using this fallback log a warning once per extension
per app instance; BUI links with app-absolute paths, external URLs, or
empty/query/hash targets use framework navigation without a compatibility
warning. Render an explicit page router to migrate
that content; pages using only framework routing do not need one.

A page that does want its library's own APIs adds a _page router_: a component
that supplies routing context scoped to that page's own path. For the reasoning
behind page-scoped routing, see
[App history and framework routing](../architecture/37-app-history.md).

:::note
A page router changes only the library that renders that page's content. The app
still owns browser history, and navigation between plugins still goes through
`AppHistoryApi`.
:::

Routing adapters are standalone frontend framework libraries published as
`@backstage/frontend-adapter-react-router-v6`,
`@backstage/frontend-adapter-react-router-v7`, and
`@backstage/frontend-adapter-tanstack-router`. Install the library alongside its
routing peers in the package that owns the page.

## Declare a router in the lazy page component

A page router is declared by rendering it, inside the lazily loaded page component. This keeps the adapter import and its
routing library out of the blueprint module. There is no extension to attach and no input to fill: this is
ordinary React, and the page router resolves its routing scope from the app node
it is rendered inside.

```tsx title="plugins/tools/src/alpha.tsx"
import { PageBlueprint } from '@backstage/frontend-plugin-api';

const toolsPage = PageBlueprint.make({
  params: {
    path: '/tools',
    loader: () => import('./components/ToolsPage').then(m => <m.ToolsPage />),
  },
});
```

With React Router, wrap the page's JSX in a page router. For TanStack Router,
[define the page content in the route tree](#use-tanstack-router).

```tsx title="./components/ToolsPage.tsx"
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';

export function ToolsPage() {
  return (
    <ReactRouterV6PageRouter>
      {/* Existing page JSX and local routes go here. */}
    </ReactRouterV6PageRouter>
  );
}
```

The resulting structure:

```text
PageBlueprint (path: /tools)          app-owned mount, matched by the framework
└── ToolsPage                         lazily loaded component
    └── ReactRouterV6PageRouter       page router — routing scoped to /tools
        └── <Routes>/<Route>          relative paths resolve from /tools
            └── page content          inherits the page's routing scope
```

Because a router is something the content adds rather than something the
framework picks, routers **nest**. Two libraries publish two different React
context objects, so a page router inside another page router's content adds a second
context instead of replacing the first. A page written with one library can
therefore host a component — or a whole sub-page — written with another, and
neither has to know about the other.

### Declare a page router at a route mount

Components loaded by `PageBlueprint` and `SubPageBlueprint` can declare a page router.
Ordinary route-bearing extensions can do the same: publish
`coreExtensionData.routePath`. The app establishes the extension's matched scope
around its complete `coreExtensionData.reactElement` output, including content
outside `ExtensionBoundary`. This also supplies implicit compatibility to older
blueprints. An empty route path also establishes a scope. Extensions that do
not output a route path inherit the surrounding routing scope. Use
`ExtensionBoundary` for extension context, loading, errors, and analytics.
The parent extension retains responsibility for composing and
rendering its children.

Content that does not introduce a route mount normally uses the page router above
it. An entity tab or card already rendered inside a routing library's nested
route should not add a page router for the enclosing page. Doing so can discard
the library's nested match and resolve relative links from the page instead of
from the tab.

### A page router with nothing to scope to is inert

Page routers need a page mount and a registered `AppHistoryApi`. If either is
missing, the React Router page routers render their children unchanged. This
lets a shared component render in the old frontend system or a standalone
unit test. The TanStack page router renders nothing because its content belongs
to the route tree, and it cannot create that tree without a mount and history.

## Use React Router v6

Existing plugins using `react-router-dom` v6 retain implicit compatibility for
relative links, nested `<Routes>` and `useParams`. Add this explicit page router to
migrate away from that fallback:

```shell
yarn --cwd plugins/<plugin-name> add @backstage/frontend-adapter-react-router-v6
```

The package expects `react-router-dom` version 6 as a peer
dependency, which a plugin using those APIs already has. Render
`ReactRouterV6PageRouter` in the lazy page component, as shown above.

## Use React Router v7

```shell
yarn --cwd plugins/<plugin-name> add @backstage/frontend-adapter-react-router-v7
```

The package expects `react-router` and `react-router-dom` version 7 as peer
dependencies, so install those too if your plugin does not already have them.

```tsx title="./components/ToolsPage.tsx"
import { ReactRouterV7PageRouter } from '@backstage/frontend-adapter-react-router-v7';

export function ToolsPage() {
  return (
    <ReactRouterV7PageRouter>
      {/* Existing page JSX and local routes go here. */}
    </ReactRouterV7PageRouter>
  );
}
```

The page's content renders inside a v7 context bound to the page's own mount
path, so relative `Link` targets, nested `<Routes>`, and `useParams` all resolve
against the page rather than against the app root.

## Use TanStack Router

```shell
yarn --cwd plugins/<plugin-name> add @backstage/frontend-adapter-tanstack-router
```

Install `@tanstack/react-router` and `@tanstack/history` alongside the adapter.

The only supported way to integrate TanStack Router is to use
`createTanStackPageRouter` with your plugin's own route tree. The page router
needs that tree to resolve relative and absolute paths reliably.

Declare a route for each path your page handles. TanStack Router shows its
not-found view for unmatched paths. If the same page content should appear
at any deeper path, add a `$` child route under the page route. In current
releases a `$` route also matches at its parent's own path with an empty tail,
and a relative link's tail resolves into the `_splat` parameter, which
inherits the current match's value — pass the tail explicitly, for example
`params={{ _splat: 'deep' }}`, when linking to a splat target.

Create the router once at module scope in the lazily loaded page component
module. Define the page layout in the route component and use `Outlet` to
render matched child routes. To share extension inputs with route components,
wrap the router in your own React context provider.

```tsx title="plugins/tools/src/components/ToolsPage.tsx"
import { createTanStackPageRouter } from '@backstage/frontend-adapter-tanstack-router';
import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { ToolDetails } from './ToolDetails';

const ToolsPageRouter = createTanStackPageRouter({
  createRouter: ({ history, routePaths }) => {
    const rootRoute = createRootRoute({ component: Outlet });
    const routeTree = rootRoute.addChildren(
      routePaths.map(routePath => {
        const pageRoute = createRoute({
          getParentRoute: () => rootRoute,
          path: routePath,
          component: () => (
            <>
              <h1>Tools</h1>
              <Outlet />
            </>
          ),
        });
        const detailsRoute = createRoute({
          getParentRoute: () => pageRoute,
          path: 'details',
          component: ToolDetails,
        });
        return pageRoute.addChildren([detailsRoute]);
      }),
    );
    return createRouter({ routeTree, history });
  },
});

export function ToolsPage() {
  return <ToolsPageRouter />;
}
```

The `history` uses app-absolute paths and shares the app's browser timeline.
Current releases of TanStack Router decode the parsed location's pathname,
so `useLocation()` inside the page shows the decoded form of the app URL.
The supplied `routePaths` contains the page's mount patterns in TanStack syntax,
including parameters. Optional static segments produce multiple unique patterns,
including repeated segments such as `/foo?/foo?`; mount
the plugin's routes at each one. For a `/` mount, attach the plugin's routes
directly to the root route. Keep TanStack's
`basepath` at `/`; the page router applies the deployment basename when producing
browser hrefs. A target such as `/catalog` can then leave the plugin through
TanStack's own `Link` or `navigate`, including when generated from a route ref.
TanStack types stay inside the adapter package and your plugin, so nothing leaks
into the framework's public contract.

The page router uses TanStack's native history implementation for subscriptions,
push and replace blockers, and navigation state. Backstage's app history owns
the shared browser timeline. If your app provides a custom `AppHistoryApi`, a
successful push or replace must update `getSnapshot()` synchronously and notify
subscribers before returning.
Numeric history traversal may finish asynchronously and notify through
`subscribe`. The built-in app history supports both requirements.

Custom histories can omit snapshot metadata they cannot report. Without entry
indices and keys, back availability and entry-based restoration are limited: the page router cannot infer
a browser stack from the URLs it has visited.

TanStack push and replace blockers apply to navigation through that page router.
They do not block navigation initiated by another page router, browser traversal,
or page unload.

## Choose a router for a sub-page

A sub-page is an ordinary route one level below its page, and it is no more
special than the page is: it declares a router by rendering one in its own
lazily loaded component. The framework matches sub-pages through the same route
tree, and the parent page chooses which child to render. A page router does not
need to know that sub-pages exist.

```tsx
const overviewSubPage = SubPageBlueprint.make({
  name: 'overview',
  params: {
    path: 'overview',
    title: 'Overview',
    loader: () => import('./components/Overview').then(m => <m.Overview />),
  },
});
```

The sub-page wraps its own JSX the same way:

```tsx title="./components/Overview.tsx"
import { ReactRouterV7PageRouter } from '@backstage/frontend-adapter-react-router-v7';

export function Overview() {
  return (
    <ReactRouterV7PageRouter>
      {/* Existing page JSX and local routes go here. */}
    </ReactRouterV7PageRouter>
  );
}
```

A page router declared here scopes itself to the **sub-page**, because the
sub-page's app node is in context when its content renders. A React Router `<Routes>` tree inside that content is therefore written
relative to the sub-page, not to the page, and a relative `Link` resolves from
the sub-page.

A page that has sub-pages owns no content region of its own, so there is nothing
above the sub-pages for a page-level router to wrap. Each sub-page picks its own
library, and sibling tabs may pick different ones — a React Router v6 tab beside
a TanStack tab is a supported combination, in either direction. A tab that
declares no page router still has working framework links.

Router-owned state belongs to the sub-page that declared the router, so it is
rebuilt when the active tab changes. The surrounding page shell — header, tabs,
breadcrumbs — stays mounted throughout, and is framework-owned, so it needs no
routing library at all.

```text
PageBlueprint (path: /tools)            page with sub-pages — no content of its own
├── SubPageBlueprint (path: overview)   sub-page — own app node and routing scope
│   └── Overview
│       └── ReactRouterV7PageRouter     scoped to /tools/overview
│           └── <Routes>/<Route>        relative paths resolve from /tools/overview
└── SubPageBlueprint (path: settings)   sibling tab — may use another library, or none
```

## Use React Aria components directly

Bind React Aria to the public navigation contract at the component's route scope.
This supports anchors and collections without custom click handlers:

```tsx
import { useRoutingIntegration } from '@backstage/frontend-plugin-api/routing';
import {
  RouterProvider,
  Link,
  GridList,
  GridListItem,
} from 'react-aria-components';

export function ToolNavigation() {
  const navigation = useRoutingIntegration();
  return (
    <RouterProvider
      useHref={navigation.createHref}
      navigate={navigation.navigate}
    >
      <Link href="/tools">Tools</Link>
      <GridList aria-label="Tool pages">
        <GridListItem id="details" textValue="Details" href="/tools/details">
          Details
        </GridListItem>
      </GridList>
    </RouterProvider>
  );
}
```

Inside a page router, these controls may also use relative targets. React
Aria uses the generated href for the browser and passes the original target to
`navigate`. It handles keyboard interaction, modified clicks, and native external
navigation. The local provider also overrides an inherited legacy integration.

Place this component inside the relevant library route. If descendants establish
new route scopes, they need their own integration at that scope. Moving this
provider to the app root would capture the root navigation callbacks and lose
those descendant semantics.

`RouterLink` is an alternative for component libraries that delegate anchor
rendering and navigation to a custom link. Forward props and refs, and pass the
original authored target. Do not combine it with a library integration that has
already resolved the href or intercepts navigation first; use that library's
routing callbacks as above instead.

## Integrate a component library

`useRoutingIntegration` from `@backstage/frontend-plugin-api/routing` provides navigation at the
calling component's route scope. Outside a page router it uses framework navigation:
app-absolute paths, external URLs, and empty/query/hash targets. Inside a page router
it also supports that library's relative destinations. The explicit framework
hooks `useAppHref` and `useAppNavigate` remain strict inside page routers.

- `createHref(target)` returns a browser-ready href including the deployment basename.
- `navigate(target, options)` accepts the original authored target, not the generated href.
- `pathname` is the current browser pathname, including the deployment basename.

For custom anchors, use the `RouterLink` primitive without built-in styling. It uses this
contextual contract and preserves refs, events, modified clicks, downloads, and
native external navigation. Use a styled library component around it for UI.

For collections that cannot render custom anchors, consume the hook where the
collection renders. For example, a library integration accepting browser hrefs
and an activation callback can use:

```tsx
import { useRoutingIntegration } from '@backstage/frontend-plugin-api/routing';

function NavigationRows({ items }) {
  const navigation = useRoutingIntegration();
  return (
    <CustomGrid
      items={items}
      getHref={item => navigation.createHref(item.target)}
      onNavigate={item => navigation.navigate(item.target)}
    />
  );
}
```

`CustomGrid` represents your component library's integration point; it remains
responsible for keyboard interaction, modified activation, downloads, and native
external links. Call `navigate` only when that library delegates client-side
navigation. Keep the authored target available rather than feeding a generated
href back into `navigate`, which would resolve it twice or repeat the basename.

The hook must run at the relevant route scope. If individual items contain deeper
router contexts, consume it in those items instead. A root provider with callbacks
captured at the app root cannot automatically observe those deeper contexts.
This also applies to a React Aria `RouterProvider`: its `useHref` can be a hook,
but its `navigate` callback is captured where that provider renders. Place that
integration at the appropriate scope, or use `RouterLink` for individual anchors.

Page routers supply `RoutingProvider` with a stable `useRoutingIntegration` hook. Consumers
invoke that hook at their own position, so it can read nested routing contexts.
The BUI app integration uses the same public contract; adapters do not depend on BUI.
This context is independent of the frozen legacy BUI routing context. Providers
do not replace app history or route matching, which remain owned by the app APIs.

## Migrate Backstage UI routing

Backstage apps configure Backstage UI (BUI) navigation automatically. Standalone
apps that relied on an ambient React Router must provide the `useNavigation` prop
on `BUIProvider`. React Router is no longer a BUI peer dependency.
Legacy core-components, including the sidebar, continue using React Router
and require the implicit React Router compatibility provided by the app.

Header tabs select the most specific matching path without case sensitivity.
Their link URLs retain the casing supplied by the navigation hook.

The hook returns a `BUINavigation` with three members:

- `createHref` resolves a target to a browser href.
- `navigate` navigates to that target and accepts `replace` and `state` options.
- `pathname` contains the current browser pathname.

The hook runs at each consuming control. Both callbacks must interpret relative
targets from that control's route scope. Resolved hrefs and `pathname` must
include the deployment basename. Nested BUI providers inherit the enclosing
hook. Without a hook, controls use an explicitly supplied React Aria
`RouterProvider` from the same installation, or native browser navigation.

When upgrading an existing integration:

1. Upgrade the app's BUI provider before upgrading separately bundled BUI components.
   Backstage apps retain the V2 React Router integration for older components.
   New providers preserve V2 through nesting, independently of the new routing hook.
1. Replace router-specific `routerOptions` with the supported `replace` and
   `state` options.
1. Use app-absolute paths or route-ref destinations outside a page router.
   Within a page router, BUI controls also accept library-relative paths.
   An empty target resolves to the current pathname, clearing query and hash.
1. Bind directly used React Aria components to `useRoutingIntegration`, as
   described in [React Aria integration](#use-react-aria-components-directly).

BUI links treat URL schemes, including custom and mixed-case schemes, as
external destinations. A scheme appearing only in a query string or fragment
does not make the link external. Targets using `javascript:`, `data:`, or
`vbscript:` instead become inert `about:blank` links and produce a console
warning. This applies to all BUI components that accept hrefs, including links
read from catalog annotations or other data.

Replace `javascript:` links with `onClick` handlers. For `data:` links, display
the content directly or create a blob URL for the download. Other schemes use
native browser navigation.

## Verify it works

Render the page in a test app and navigate through `apis.get(coreApis.appHistory)`:

```tsx title="plugins/tools/src/alpha.test.tsx"
import { coreApis } from '@backstage/frontend-plugin-api';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';

it('renders the tools page under a TanStack router', async () => {
  const { apis } = renderTestApp({
    extensions: [toolsPage],
    initialRouteEntries: ['/tools'],
  });
  const appHistory = apis.get(coreApis.appHistory)!;

  expect(await screen.findByText('Tools')).toBeInTheDocument();

  appHistory.navigate('/tools/details');

  expect(await screen.findByText('Tool details')).toBeInTheDocument();
});
```

If the page renders but navigation does not move it, check that the content
navigates with the page router's own APIs or with `useAppNavigate` from
`@backstage/frontend-plugin-api`, rather than writing to `window.history`
directly.

## Support for other libraries

The three adapters above are the supported ones, and they are maintained in the
Backstage repository. Adding support for another routing library is a
contribution to Backstage rather than a plugin-side extension point.

If your plugin needs a library that is not covered here, open an issue. The
existing adapters are small, and their source in `packages/frontend-adapter-react-router-v6`,
`packages/frontend-adapter-react-router-v7` and `packages/frontend-adapter-tanstack-router` is the reference
for what a new one does:

- Project the app's history and the page's mount into the library's own history
  interface, and never call `window.history.pushState` or `replaceState`.
- Build no routes of its own for sub-pages. The framework's route matching, one
  level above the page, has already decided which sub-page is showing, so the
  content an adapter is handed is opaque.
- Skip router creation when either the mount or history is missing. Adapters
  that accept `children` should render them unchanged in that case.

Whatever the active page or sub-page produces is opaque to any page router
around it, and a page router component receives only `children`. First-party
adapters read their routing scope through `RouteResolutionApi.resolvePath`,
using the current app node and an app-relative pathname. The app compiles the
routing tree and indexes node ancestry once, then shares matching results
across consumers.

Calling `resolvePath({ pathname })` returns `{ matches }`, ordered from
outermost to innermost. Supplying `node` limits the result to that node and its
app-tree ancestors, including routing scope inherited by extensions without a
path. Each match includes its node, concrete base path, accumulated route
pattern, decoded parameters, and whether the route contributes a path.
The pathname excludes the deployment basename and can differ from the current
location, allowing adapters to resolve navigation before React renders it.
Concrete mount paths and route patterns do not need a separate React context
or adapter props.

## Prefer framework routing for shared components

Pages that only render content, follow links, or read query parameters do not
need a page router. Use `useAppLocation` for the app-absolute location and
`useAppSearchParams` for query state. These hooks subscribe to the shared app
history and fall back to React Router in the old frontend system.

Use `useRouteRefParams` with a route reference for framework route parameters,
and `useAppNavigate` for app-absolute navigation, including destinations from route
refs. Relative paths belong to a page router. Keep a page router when
content renders that library's nested routes, outlets, or other library-specific
features. Declaring a page router for a shared link or query hook alone is unnecessary.
