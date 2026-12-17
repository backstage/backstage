> For the complete documentation index, see [llms.txt](/llms.txt)

# App History and Framework Routing

> App history and framework routing

## Introduction

The [routes documentation](https://backstage.io/docs/frontend-system/architecture/routes.md) explains how to create and bind route
references so that plugins can link to each other. This page covers what happens
underneath those references: how the app owns browser history, how framework
routing resolves navigation on every page, how route-bearing extensions are
mounted and matched, and the limits and compatibility rules of the model.

Pages that want their routing library's own APIs render a
[page router](https://backstage.io/docs/frontend-system/building-plugins/page-routers.md) inside their own content.
Page routers never replace app history; they add library-scoped routing on top
of it.

## App history

The app uses one `AppHistoryApi` for navigation. By default it owns browser
history; apps can register a custom history implementation.

`AppHistoryApi` exposes a synchronous external store through `getSnapshot()` and
`subscribe(listener)`. Snapshots contain the app-relative `location` and
optional history `action`, `entry` (an opaque key and optional index), and
`length`. Index and length describe the same host-tracked history range, which
need not include the browser's entire session history. Unknown metadata is
omitted rather than replaced with guessed values.

Snapshots are immutable and cached until navigation is published. Every
committed navigation publishes a new snapshot, including pushes or replacements
at the same URL; the nested location retains its identity while its fields are
unchanged. A push creates a new entry key, replacement preserves it, and
traversal restores the selected entry's key:

```text
push        creates a new entry key
replace     preserves the current entry key
traversal   restores the selected entry's key
```

React Router page routers maintain separate location keys: push and replacement
create new location keys, while traversal restores them. Subscribers read the
updated snapshot when notified; subscribing does not immediately invoke the
listener. The store functions have stable identities and can be passed directly
to `useSyncExternalStore`. Ordinary plugin code can use `useAppLocation`, which
returns the snapshot's location. The hook observes history changes, including
metadata-only updates, while the returned location retains its identity when its
fields are unchanged.

Reading a snapshot or rendering a component again does not publish browser
history writes. The default history keeps direct `replaceState` calls silent
when the pathname and hash are unchanged, allowing plugins to persist query
parameters without navigation. In browsers with the Navigation API, third-party
`pushState` calls and replacements that change the pathname or hash are
observed. Without that API, raw history writes are not reported until browser
traversal or native hash navigation occurs. Navigation through `AppHistoryApi`
and the page routers is always observed, including query-only replacements.

Subscribers may navigate synchronously, for example to redirect to another page.
The default history rejects excessively deep synchronous navigation chains with
a diagnostic error to stop runaway subscriber cycles. Independent navigation
requests are unaffected; the guard does not defer or schedule notifications.

Existing pages retain implicit React Router v6 matches while they migrate to
explicit page routers. The root React Router v6 context remains available for
shared UI.

The default history is created when first requested. Preparing an app without
using its history does not attach a browser history listener. Histories supplied
by the app or reused from another session remain owned by their supplier.

For the design background, see
[RFC #33603](https://github.com/backstage/backstage/issues/33603).

## What framework routing gives you

Route refs work in every page, with or without a routing library. `useRouteRef`
resolves a route ref to a path, `useRouteRefParams` reads the parameters the
route pattern names, and `useAppHref` turns an app-absolute path into a
browser-ready href. None of them require a page router, so a plugin using only
these hooks needs no adapter package.

`useRouteRefParams` returns exactly the parameter names declared by the supplied
route ref. Parameters that the current location does not bind have the value
`undefined`. The undeclared splat `*` is not included; use the page router's own
parameter API if your content needs the matched tail. In the old frontend
system, the hook reads parameters from React Router. Matched extension
parameters take precedence over values inferred from a sub-route path, so
navigating deeper within a sub-page retains its bound parameters.

`useAppLocation` reads the app-absolute location, and `useAppSearchParams` reads
and updates query parameters. Both use app history in the new frontend system
and fall back to React Router in the old frontend system.

Framework destinations must start with `/`, excluding the deployment basename.
Paths returned by `useRouteRef` can be passed to `useAppNavigate`, `useAppHref`,
Backstage UI (BUI) controls, or a page router's native navigation APIs.
`/catalog` always means that path from the app root, even inside another
plugin's page router.

`AppHistoryApi.navigate` accepts these destinations or a numeric history delta
for Back and Forward navigation. External destinations use browser navigation,
with `replace` honored and `state` ignored. `AppHistoryApi.createHref` adds the
deployment basename. Both methods replace executable URL schemes with
`about:blank` and a warning.

Empty, query-only, and hash-only targets keep the current pathname. An empty
target clears query and hash. Path-relative targets such as `details`, `.` and
`../edit` are rejected by framework navigation, including explicit framework
hooks. `RouterLink` and `useRoutingIntegration` instead follow the nearest page
router when relative navigation is needed. The page router supplies its
library's relative-path semantics to BUI controls too.

`RouteResolutionApi.resolvePath` supplies matched ancestry for adapters and
parameter consumers. It does not resolve link destinations. Custom framework
integrations can use `AppHistoryApi.createHref` and `navigate` directly.

React Router's own APIs — `useParams`, `useNavigate`, `useLocation`, `<Routes>`
and relative `Link` targets — read React Router context. Existing v6 pages
retain implicit page matches; explicit page routers migrate away from that
fallback. See
[Choose a Router for a Page](https://backstage.io/docs/frontend-system/building-plugins/page-routers.md).

## Absolute and cross-plugin navigation

Page routers scope relative navigation to their page. App-absolute destinations,
including paths resolved from route refs, also support cross-plugin navigation.

For navigation that does cross the boundary, `@backstage/frontend-plugin-api`
exports `useAppNavigate` and `useAppHref`. The pair mirrors the `navigate` and
`useHref` props of
[React Aria's `RouterProvider`](https://react-spectrum.adobe.com/react-aria/routing.html).
`useAppNavigate` reads the app's `AppHistoryApi` when one is registered and
falls back to React Router when it is not, so the same plugin code runs under
both the new and the old frontend system. That fallback is also why the example
below imports `useRouteRef` from `@backstage/core-plugin-api`, which resolves
route refs in either system.

```tsx
import { useRouteRef } from '@backstage/core-plugin-api';
import { useAppNavigate } from '@backstage/frontend-plugin-api';
import { rootRouteRef } from '../routes';

export function useNavigateToSearchQuery() {
  const searchRoute = useRouteRef(rootRouteRef);
  const navigate = useAppNavigate();

  return (query: string) => {
    navigate(`${searchRoute()}?query=${encodeURIComponent(query)}`);
  };
}
```

`useAppHref` is the counterpart that resolves a path to a browser-ready href,
for a plain `<a>` for example, with the same React Router fallback.

For declarative cross-plugin links, resolve the route ref with `useRouteRef` and
pass the path to a BUI `Link`:

```tsx
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { Link } from '@backstage/ui';

export function EntityNameLink(props: {
  kind: string;
  namespace: string;
  name: string;
}) {
  const entityHref = useRouteRef(entityRouteRef);
  if (!entityHref) {
    return <>{props.name}</>;
  }

  return (
    <Link
      href={entityHref({
        kind: props.kind,
        namespace: props.namespace,
        name: props.name,
      })}
    >
      {props.name}
    </Link>
  );
}
```

`useRouteRef` combined with `useAppNavigate` supports programmatic navigation.
If your plugin already depends on `EntityRefLink` from
`@backstage/plugin-catalog-react`, its links use app history in the new frontend
system and retain React Router navigation in the old frontend system.

## Page mounting and errors

Each parent extension still chooses how to render its children. Route matching
does not render every matching extension automatically or replace the parent
layout.

If a matched page throws outside its own error boundaries, the app renders its
configured error display with the plugin, error, and retry action. This is
separate from the not-found page used when no route matches. Navigating to
another concrete page mount clears the previous failure without remounting
healthy pages on ordinary parameter changes.

Page content also stays mounted across app shell re-renders and navigation
between URLs served by the same page. This preserves local state such as open
dialogs and unfinished form input. Page headers remain visible while content
loads or displays an error.

If a page path collides with a sub-page route, the explicitly registered page
path wins regardless of installation order, and the app logs a warning. A page
without its own index content redirects its root to its first routed tab, so the
parent page can still reach its own tabs.

Implicit React Router v6 compatibility is supplied at each route-bearing
extension's output, independently of `ExtensionBoundary`. The app also retains a
root compatibility projection for app chrome; none of these projections owns a
separate browser history. An explicit page router overrides that compatibility
inside the output.

## Testing

`renderInTestApp` and `renderTestApp` from `@backstage/frontend-test-utils`
drive an in-memory `AppHistoryApi` and expose it through
`apis.get(coreApis.appHistory)` on the render result for navigation and location
assertions. See
[Testing](https://backstage.io/docs/frontend-system/building-plugins/testing.md#navigation-and-app-history) for the
details.

## Limits of the model

The app root still projects React Router v6 context, because third-party chrome
written for the new frontend system may read it. Legacy core-components also
retain their React Router dependency. This projection is temporary: once the old
frontend system and the legacy core-components are fully deprecated, the app
root will no longer project React Router v6 context.

Page routers supply a component-library-neutral `RoutingProvider`. Its hook runs
at each consumer's route scope and returns href creation, navigation, and the
current browser pathname. Generated hrefs and pathname include the deployment
basename; navigation accepts the original authored target. Outside explicit or
implicit page routers, the default uses app history with strict framework
semantics.

Backstage UI receives a `useNavigation` hook through `BUIProvider`. The app
binds that hook to the public `useRoutingIntegration` contract. Other component
libraries can consume the same contract without BUI dependencies or duplicated
resolution. The separate frozen V2 BUI integration retains React Router behavior
for older consumers and is preserved through nested providers.

BUI controls bind that integration to a local React Aria provider. React Aria
owns link activation and native browser behavior; BUI does not detect a routing
library or handle modified clicks itself. This integration applies to BUI
controls; plugins using React Aria directly can
[compose with RouterLink](https://backstage.io/docs/frontend-system/building-plugins/page-routers.md#use-react-aria-components-directly)
using the public routing APIs.

An app releases its browser history listener when its React root is torn down or
a hot refresh replaces the app within the existing root. The replacement app
starts its own bootstrap flow. Replaying effects for the same app in React
StrictMode keeps its listener active.

A router library can block navigation that starts inside its own page, but not
navigation that starts anywhere else, because `AppHistoryApi` has no shared
blocker contract.

## Redirect compatibility

Configured redirects and pages share specificity ranking. A more specific page
takes precedence over a broad redirect; a redirect wins an equal-pattern tie.
Redirect destinations are URL templates: named parameters can be embedded in
segments, and splats can appear anywhere in the path, query, or fragment.
Parameter values are URL-encoded, retaining splat path separators.

Trailing slashes are preserved. Omitted query and fragment components inherit
the incoming values; explicitly empty components (`?` and `#`) clear them.

Deployment basename matching is case-insensitive without changing the spelling
of the remaining path. When upgrading an existing React Router app, persisted
browser history entries retain their user state both on reload and when reached
through Back or Forward navigation. App-owned navigation state is preserved
intact even when its shape resembles legacy router metadata, with or without the
browser Navigation API.
