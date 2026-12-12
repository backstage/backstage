> For the complete documentation index, see [llms.txt](/llms.txt)

# Frontend Routes

> Frontend routes

## Introduction

Each Backstage plugin is an isolated piece of functionality that doesn't typically communicate directly with other plugins. In order to achieve this, there are many parts of the frontend system that provide a layer of indirection for cross-plugin communication, and the routing system is one of them.

The Backstage routing system makes it possible to implement navigation across plugin boundaries, without each individual plugin knowing the concrete path or location of other plugins in the routing hierarchy, or even its own. This is achieved through the concept of route references, which are opaque reference values that can be shared and used to create concrete links to different parts of an app. The route ref paths can be configured both at plugin level (by plugin developers) and at the app level (by integrators). It is up to plugin developers to create route references for any page content in their plugin that they want it to be possible to link to or from.

## Route References

Plugin developers create a `RouteRef` to expose a path in Backstage's routing system. You will see below how routes are defined programmatically, but before diving into code, let us explain how to configure them at the app level. In spite of the fact that plugin developers choose a default route path for the routes their plugin provides, paths are configurable, so app integrators can set a custom path to a route whenever they like to (more information in the following sections).

There are three types of route references: regular route, sub route, and external route, and we will cover both the concept and code definition for each.

### Creating a Route Reference

Route references, also known as "absolute" or "regular" routes, are created as follows:

```tsx title="plugins/catalog/src/routes.ts"
import { createRouteRef } from '@backstage/frontend-plugin-api';

// Creates a route reference, which is not yet associated with any plugin page
export const indexRouteRef = createRouteRef();
```

Note that you often want to create the route references themselves in a different file than the one that creates the plugin instance, for example a top-level `routes.ts`. This is to avoid circular imports when you use the route references from other parts of the same plugin.

Route refs do not have any behavior themselves. They are an opaque value that represents route targets in an app, which are bound to specific paths at runtime. Their role is to provide a level of indirection to help link together different pages that otherwise wouldn't know how to route to each other.

### Providing Route References to Plugins

The code snippet in the previous section does not indicate which plugin the route belongs to. To do so, you have to use it in the creation of any kind of routable extension, such as a page extension:

```tsx title="plugins/catalog/src/plugin.tsx"
import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { indexRouteRef } from './routes';

const catalogIndexPage = PageBlueprint.make({
  // The `name` option is omitted because this is an index page
  params: {
    path: '/entities',
    // highlight-next-line
    routeRef: indexRouteRef,
    loader: () => import('./components').then(m => <m.IndexPage />),
  },
});

export default createFrontendPlugin({
  pluginId: 'catalog',
  // highlight-start
  routes: {
    index: indexRouteRef,
  },
  // highlight-end
  extensions: [catalogIndexPage],
});
```

In the example above we associated the `indexRouteRef` with the `catalogIndexPage` extension and provided both the route ref and page via the Catalog plugin. So, when this plugin is installed in the app, the index page will become associated with the newly created `RouteRef`, making it possible to use the route ref to navigate the page extension.

It may seem unclear why we configure the `routes` option when creating a plugin as the route has already been passed to the extension. We do that to make it possible for other plugins to route to our page, which is explained in detail in the [binding routes](#binding-external-route-references) section.

### Defining References with Path Parameters

Route references optionally accept a `params` option, which will require the listed parameter names to be present in the route path. Here is how you create a reference for a route that requires a `kind`, `namespace` and `name` parameters, like in this path `/entities/:kind/:namespace/:name`:

```tsx title="plugins/catalog/src/routes.ts"
import { createRouteRef } from '@backstage/frontend-plugin-api';

export const detailsRouteRef = createRouteRef({
  // The parameters that must be included in the path of this route reference
  // highlight-next-line
  params: ['kind', 'namespace', 'name'],
});
```

### Using a Route Reference

Route references can be used to link to page in the same plugin, or to pages in different plugins. In this section we will cover the first scenario. If you are interested in linking to a page of a different plugin, please go to the [external routes](#external-route-references) section below.

Suppose we are creating a plugin that renders a Catalog index page with a link to a "Foo" component details page. Here is the code for the index page:

```tsx title="plugins/catalog/src/components/IndexPage.tsx"
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { detailsRouteRef } from '../routes';

export const IndexPage = () => {
  // highlight-next-line
  const getDetailsPath = useRouteRef(detailsRouteRef);
  return (
    <div>
      <h1>Index Page</h1>
      {/* highlight-next-line */}
      {getDetailsPath && (
        <a
          {/* highlight-start */}
          href={getDetailsPath({
            kind: 'component',
            namespace: 'default',
            name: 'foo',
          })}
          {/* highlight-end */}
        >
          See "Foo" details
        </a>
      )}
    </div>
  );
};
```

We use the `useRouteRef` hook to create a link generator function that returns the details page path. First we need to check whether the route is available, the link generator function will be `undefined` if it isn't. We then call the link generator, passing it an object with the kind, namespace, and name. These parameters are used to construct a concrete path to the "Foo" details page.

Let's see how the details page can get the parameters from the URL:

```tsx title="plugins/catalog/src/components/DetailsPage.tsx"
import { useRouteRefParams } from '@backstage/frontend-plugin-api';
import { detailsRouteRef } from '../routes';

export const DetailsPage = () => {
  // highlight-next-line
  const params = useRouteRefParams(detailsRouteRef);
  return (
    <div>
      <h1>Details Page</h1>
      <ul>
        {/* highlight-start */}
        <li>Kind: {params.kind}</li>
        <li>Namespace: {params.namespace}</li>
        <li>Name: {params.name}</li>
        {/* highlight-end */}
      </ul>
    </div>
  );
};
```

In the code above, we are using the `useRouteRefParams` hook to retrieve the entity-composed id from the URL. The parameter object contains three values: kind, namespace, and name. We can display these values or call an API using them.

Since we are linking to pages of the same package, we are using a route ref directly. However, in the following sections, you will see how to link to pages of different plugins.

## External Route References

External routes are made for linking to a page of an external plugin.
For this section example, let's assume that we want to link from the Catalog entities list page to the Scaffolder create component page.

We don't want to reference the Scaffolder plugin directly, since that would create an unnecessary dependency. It would also provide little flexibility in allowing the app to tie plugins together, with the links instead being dictated by the plugins themselves. To solve this, we use an `ExternalRouteRef`. Much like regular route references, they can be passed to `useRouteRef` to create concrete URLs, but they can not be used in page extensions and instead have to be associated with a target route using route bindings in the app.

We create a new `RouteRef` inside the Scaffolder plugin, using a neutral name that describes its role in the plugin rather than a specific plugin page that it might be linking to, allowing the app to decide the final target. If the Catalog entity list page for example wants to link the Scaffolder create component page in the header, it might declare an `ExternalRouteRef` similar to this:

```tsx title="plugins/catalog/src/routes.ts"
import { createExternalRouteRef } from '@backstage/frontend-plugin-api';

export const createComponentExternalRouteRef = createExternalRouteRef();
```

External routes are also used in a similar way as regular routes:

```tsx title="plugins/catalog/src/components/IndexPage.tsx"
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { createComponentExternalRouteRef } from '../routes';

export const IndexPage = () => {
  // highlight-next-line
  const getCreateComponentPath = useRouteRef(createComponentExternalRouteRef);
  return (
    <div>
      <h1>Index Page</h1>
      {/* highlight-start */}
      {getCreateComponentPath && (
        <a href={getCreateComponentPath()}>Create Component</a>
      )}
      {/* highlight-end */}
    </div>
  );
};
```

Given the above binding, using `useRouteRef(createComponentExternalRouteRef)` within the Catalog plugin will let us create a link to whatever path the Scaffolder create component page is mounted at. Note that there is no direct dependency between the Catalog plugin and Scaffolder, that is, we are not importing the `createComponentExternalRouteRef` from the Scaffolder package.

Now the only thing left is to provide the page and external route via a plugin:

```tsx title="plugins/catalog/src/plugin.tsx"
import {
  createFrontendPlugin,
  PageBlueprint,
  useRouteRef,
} from '@backstage/frontend-plugin-api';
import { indexRouteRef, createComponentExternalRouteRef } from './routes';

const catalogIndexPage = PageBlueprint.make({
  params: {
    path: '/entities',
    routeRef: indexRouteRef,
    loader: () => import('./components').then(m => <m.IndexPage />),
  },
});

export default createFrontendPlugin({
  pluginId: 'catalog',
  routes: {
    index: indexRouteRef,
  },
  // highlight-start
  externalRoutes: {
    createComponent: createComponentExternalRouteRef,
  },
  extensions: [catalogIndexPage],
  // highlight-end
});
```

External routes can also have parameters. For example, if you want to link to an entity's details page from Scaffolder, you'll need to create an external route that receives the same parameters the Catalog details page expects:

```tsx title="plugins/scaffolder/src/routes.ts"
import { createExternalRouteRef } from '@backstage/frontend-plugin-api';

export const entityDetailsExternalRouteRef = createExternalRouteRef({
  // highlight-next-line
  params: ['kind', 'namespace', 'name'],
});
```

Now let's move on and configure the app to resolve these external routes, so that the Scaffolder links to the Catalog entity page, and the Catalog links to the Scaffolder page.

### Binding External Route References

The association of external routes is controlled by the app. Each `ExternalRouteRef` of a plugin should be bound to an actual `RouteRef`, usually from another plugin. The binding process happens once at app startup, and is then used through the lifetime of the app to help resolve concrete route paths.

Using the above example of the Catalog entities list page to the Scaffolder create component page, we might do something like this in the app configuration file:

```yaml title="app-config.yaml"
app:
  routes:
    bindings:
      # point to the Scaffolder create component page when the Catalog create component ref is used
      # highlight-next-line
      catalog.createComponent: scaffolder.index
      # point to the Catalog details page when the Scaffolder component details ref is used
      # highlight-next-line
      scaffolder.componentDetails: catalog.details
      # explicitly disable the default route binding from the scaffolder to the catalog import page
      scaffolder.registerComponent: false
```

Setting a binding to `false` disables the external route, including its default target. Links using that route will be unavailable.

We also have the ability to express this in code as an option to `createApp`, but you of course only need to use one of these two methods:

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import catalog from '@backstage/plugin-catalog';
import scaffolder from '@backstage/plugin-scaffolder';

const app = createApp({
  // highlight-start
  bindRoutes({ bind }) {
    bind(catalog.externalRoutes, {
      createComponent: scaffolder.routes.createComponent,
    });
    bind(scaffolder.externalRoutes, {
      componentDetails: catalog.routes.details,
      registerComponent: false,
    });
  },
  // highlight-end
});

export default app.createRoot();
```

Note that we are not importing and using the `RouteRef`s directly in the app, and instead rely on the plugin instance to access routes of the plugins. This provides better namespacing and discoverability of routes, as well as reduce the number of separate exports from each plugin package.

Another thing to note is that this indirection in the routing is particularly useful for open source plugins that need to provide flexibility in how they are integrated. For plugins that you build internally for your own Backstage application, you can choose to use direct imports or even concrete route path strings directly. Although there can be some benefits to using the full routing system even in internal plugins: it can help you structure your routes, and as you will see further down it also helps you manage route parameters.

### Default Targets for External Route References

It is possible to define a default target for an external route reference, potentially removing the need to bind the route in the app. This reduces the need for configuration when installing new plugins through providing a sensible default. It is of course still possible to override the route binding in the app, as long as the external route ref is exported via the `externalRoutes` property of the plugin instance.

The default target uses the same syntax as the route binding configuration, and will only be used if the target plugin and route exist. For example, this is how the catalog can define a default target for the create component external route in a way that removes the need for the binding in the previous example:

```tsx title="plugins/catalog/src/routes.ts"
import { createExternalRouteRef } from '@backstage/frontend-plugin-api';

export const createComponentExternalRouteRef = createExternalRouteRef({
  // highlight-next-line
  defaultTarget: 'scaffolder.createComponent',
});
```

## Sub Route References

The last kind of route ref that can be created is a `SubRouteRef`, which can be used to create a route ref with a fixed path relative to an absolute `RouteRef` or another `SubRouteRef`. They are useful if you have a page that internally is mounted at a sub route of a page extension component, and you want other plugins to be able to route to that page. And they can be a useful utility to handle routing within a plugin itself as well.

For example:

```tsx title ="plugins/catalog/src/routes.ts"
import {
  createRouteRef,
  createSubRouteRef,
} from '@backstage/frontend-plugin-api';

export const indexRouteRef = createRouteRef();
// highlight-start
export const detailsSubRouteRef = createSubRouteRef({
  parent: indexRouteRef,
  path: '/details',
});
// highlight-end
```

There are substantial differences between creating subroutes and regular or external routes because subroutes are associated with regular routes, and the sub route path must be specified. The path string must include the parameters if this sub route has them:

```tsx title ="plugins/catalog/src/routes.ts"
// Omitting rest of the previous example file
export const detailsSubRouteRef = createSubRouteRef({
  parent: indexRouteRef,
  // highlight-next-line
  path: '/:name/:namespace/:kind',
});
```

A `SubRouteRef` can also be the parent of another `SubRouteRef`. This lets route
references follow the same hierarchy as nested application routes:

```tsx title="plugins/catalog/src/routes.ts"
export const revisionSubRouteRef = createSubRouteRef({
  parent: indexRouteRef,
  path: '/:name/:revision',
});

export const revisionAttachmentsSubRouteRef = createSubRouteRef({
  parent: revisionSubRouteRef,
  path: '/attachments',
});
```

Each `path` passed to `createSubRouteRef` is relative to its immediate parent.
The nested route inherits all parameters from its ancestors, so
`useRouteRef(revisionAttachmentsSubRouteRef)` requires both `name` and
`revision`. Parameter names must be unique across the entire parent chain.

Sub-route refs are framework routing, so `useRouteRef` and `useRouteRefParams`
resolve them in any page. Registering the sub-route as an actual React Router
`<Route>`, as the example below does, is a separate decision: it needs React
Router context. Existing v6 pages retain implicit compatibility; an explicit
adapter in the lazy page component migrates away from that fallback.

```tsx title="plugins/catalog/src/components/IndexPage.tsx"
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { indexRouteRef, detailsSubRouteRef } from '../routes';
import { DetailsPage } from './DetailsPage';

export const IndexPage = () => (
  <ReactRouterV6PageRouter>
    <IndexPageContent />
  </ReactRouterV6PageRouter>
);

const IndexPageContent = () => {
  const { pathname } = useLocation();

  // highlight-start
  const getIndexPath = useRouteRef(indexRouteRef);
  const getDetailsPath = useRouteRef(detailsSubRouteRef);
  // highlight-end

  return (
    <div>
      <h1>Index Page</h1>
      {/* Linking to the details sub route */}
      {/* highlight-start */}
      {pathname === getIndexPath?.() ? (
        <a
          {/* Setting the details sub route params */}
          href={getDetailsPath?.({
            kind: 'component',
            namespace: 'default',
            name: 'foo',
          })}
        >
          Show details
        </a>
        {/* highlight-end */}
      ) : (
        {/* highlight-next-line */}
        <a href={getIndexPath?.()}>Hide details</a>
      )}
      {/* Registering the details sub route */}
      <Routes>
        {/* highlight-next-line */}
        <Route path={detailsSubRouteRef.path} element={<DetailsPage />} />
      </Routes>
    </div>
  );
};
```

This is how you can get the parameters of a sub route URL. Read them from the
route ref rather than from React Router: `useRouteRefParams` answers from the
framework, so it works whether or not the page declared an adapter, and it is
typed by the sub-route's own path.

```tsx title="plugins/catalog/src/components/DetailsPage.tsx"
import { useRouteRefParams } from '@backstage/frontend-plugin-api';
import { detailsSubRouteRef } from '../routes';

export const DetailsPage = () => {
  // highlight-next-line
  const params = useRouteRefParams(detailsSubRouteRef);
  return (
    <div>
      <h1>Details Sub Page</h1>
      <ul>
        {/* highlight-start */}
        <li>Kind: {params.kind}</li>
        <li>Namespace: {params.namespace}</li>
        <li>Name: {params.name}</li>
        {/* highlight-end */}
      </ul>
    </div>
  );
};
```

Finally, see how a plugin can provide subroutes. Because `IndexPage` builds a
React Router `<Routes>` tree, the page declares a React Router adapter by
rendering one inside its lazily loaded component:

```tsx title="plugins/catalog/src/plugin.tsx"
import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { indexRouteRef, detailsSubRouteRef } from './routes';

const catalogIndexPage = PageBlueprint.make({
  params: {
    path: '/entities',
    routeRef: indexRouteRef,
    // highlight-start
    loader: () => import('./components').then(m => <m.IndexPage />),
    // highlight-end
  },
});

export default createFrontendPlugin({
  pluginId: 'catalog',
  routes: {
    index: indexRouteRef,
    // highlight-next-line
    details: detailsSubRouteRef,
  },
  extensions: [catalogIndexPage],
});
```

The adapter is imported by `IndexPage`, so it loads with the page component. The blueprint only loads that component.

## Route Aliases - Overriding Routed Extensions in Modules

It is possible to [override extensions of a plugin using a module](https://backstage.io/docs/frontend-system/architecture/extension-overrides.md#creating-a-frontend-module). In some cases the extension you're overriding may require a route reference. You could import the plugin instance and access the it via the `routes` property, but this creates a direct dependency on the plugin and risks leading to package duplication issues that would also break the route reference.

Instead of accessing the route reference directly, you can create a new route reference that acts as an alias for the original one from the plugin. For example, you can override the catalog index page with a custom one like this:

```tsx
const indexRouteRef = createRouteRef({ aliasFor: 'catalog.catalogIndex' });

export default createFrontendModule({
  pluginId: 'catalog',
  extensions: [
    PageBlueprint.make({
      params: {
        path: '/catalog',
        routeRef: indexRouteRef,
        loader: () =>
          import('./CustomCatalogIndexPage').then(m => (
            <m.CustomCatalogIndexPage />
          )),
      },
    }),
  ],
});
```

Aliases are limited to the plugin that they are defined in. These aliases can also be imported and used as usual with for example `useRouteRef`, but they must always be registered in the app via an extension for this to work. For example, the following will not work:

```tsx
function MyInvalidComponent() {
  // This is NOT valid
  const link = useRouteRef(
    createRouteRef({ aliasFor: 'catalog.catalogIndex' }),
  );

  // ...
}
```

## Scoped plugin routing

The app uses one `AppHistoryApi` for navigation. By default it owns browser
history; apps can register a custom history implementation.

`AppHistoryApi` exposes a synchronous external store through `getSnapshot()`
and `subscribe(listener)`. Snapshots contain the app-relative `location` and
optional history `action`, `entry` (an opaque key and optional index), and
`length`. Index and length describe the same host-tracked history range, which
need not include the browser's entire session history. Unknown metadata is
omitted rather than replaced with guessed values.

Snapshots are immutable and cached until navigation is published. Every committed
navigation publishes a new snapshot, including pushes or replacements at the
same URL; the nested location retains its identity while its fields are
unchanged. A push creates a new entry key, replacement preserves it, and
traversal restores the selected entry's key. React Router adapters maintain separate location keys: push and replacement create new location keys, while traversal restores them. Subscribers read the updated
snapshot when notified; subscribing does not immediately invoke the listener.
The store functions have stable identities and can be passed directly to
`useSyncExternalStore`. Ordinary plugin code can use `useAppLocation`, which
returns the snapshot's location. The hook observes history changes, including
metadata-only updates, while the returned location retains its identity when
its fields are unchanged.

Reading a snapshot or rendering a component again does not publish browser history writes. The
default history keeps direct `replaceState` calls silent when the pathname and
hash are unchanged, allowing plugins to persist query parameters without
navigation. In browsers with the Navigation API, third-party `pushState` calls
and replacements that change the pathname or hash are observed. Without that
API, raw history writes are not reported until browser traversal or native hash
navigation occurs. Navigation through `AppHistoryApi` and the routing adapters
is always observed, including query-only replacements.

Subscribers may navigate synchronously, for example to redirect to another page.
The default history rejects excessively deep synchronous navigation chains with
a diagnostic error to stop runaway subscriber cycles. Independent navigation requests
are unaffected; the guard does not defer or schedule notifications.

Existing pages retain implicit React Router v6 matches while they migrate to explicit adapters.
The root React Router v6 context remains available for shared UI.

The default history is created when first requested. Preparing an app without
using its history does not attach a browser history listener. Histories supplied
by the app or reused from another session remain owned by their supplier.

For the design background, see [RFC #33603](https://github.com/backstage/backstage/issues/33603).

### What framework routing gives you

Route refs work in every page, with or without a routing library. `useRouteRef`
resolves a route ref to a path, `useRouteRefParams` reads the parameters the
route pattern names, and `useAppHref` turns an app-absolute path into a browser-ready
href. None of them require a page router, so a plugin using only these hooks
needs no adapter.

`useRouteRefParams` returns exactly the parameter names declared by the supplied
route ref. Parameters that the current location does not bind have the value
`undefined`. The undeclared splat `*` is not included; use the page router's own
parameter API if your content needs the matched tail. In the old frontend
system, the hook reads parameters from React Router. Matched extension parameters
take precedence over values inferred from a sub-route path, so navigating deeper
within a sub-page retains its bound parameters.

`useAppLocation` reads the app-absolute location, and `useAppSearchParams` reads
and updates query parameters. Both use app history in the new frontend system
and fall back to React Router in the old frontend system.

Framework destinations must start with `/`, excluding the deployment basename.
Paths returned by `useRouteRef` can be passed to `useAppNavigate`, `useAppHref`,
BUI controls, or a page router's native navigation APIs. `/catalog` always means
that path from the app root, even inside another plugin's adapter.

`AppHistoryApi.navigate` accepts these destinations or a numeric history delta
for Back and Forward navigation. External destinations use browser navigation,
with `replace` honored and `state` ignored. `AppHistoryApi.createHref` adds the
deployment basename. Both methods replace executable URL schemes with
`about:blank` and a warning.

Empty, query-only, and hash-only targets keep the current pathname. An empty
target clears query and hash. Path-relative
targets such as `details`, `.` and `../edit` are rejected by framework navigation,
including explicit framework hooks. `RouterLink` and `useRoutingIntegration` instead
follow the nearest adapter when relative navigation is needed.
The adapter supplies its library's relative-path semantics to BUI controls too.

`RouteResolutionApi.resolvePath` supplies matched ancestry for adapters and
parameter consumers. It does not resolve link destinations. Custom framework
integrations can use `AppHistoryApi.createHref` and `navigate` directly.

React Router's own APIs — `useParams`, `useNavigate`, `useLocation`, `<Routes>`
and relative `Link` targets — read React Router context. Existing v6 pages
retain implicit page matches; explicit adapters migrate away from that fallback. See
[Page routers](#page-routers) below.

### Absolute and cross-plugin navigation

Page adapters scope relative navigation to their page. App-absolute destinations,
including paths resolved from route refs, also support cross-plugin navigation.

For navigation that does cross the boundary, `@backstage/frontend-plugin-api` exports `useAppNavigate` and `useAppHref`. The pair mirrors the `navigate` and `useHref` props of [React Aria's `RouterProvider`](https://react-spectrum.adobe.com/react-aria/routing.html). `useAppNavigate` reads the app's `AppHistoryApi` when one is registered and falls back to React Router when it is not, so the same plugin code runs under both the new and the old frontend system. That fallback is also why the example below imports `useRouteRef` from `@backstage/core-plugin-api`, which resolves route refs in either system.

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

`useAppHref` is the counterpart that resolves a path to a browser-ready href, for a plain `<a>` for example, with the same React Router fallback.

For declarative cross-plugin links, resolve the route ref with `useRouteRef` and pass the path to a BUI `Link`:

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

`useRouteRef` combined with `useAppNavigate` supports programmatic navigation. If your plugin already depends on `EntityRefLink` from `@backstage/plugin-catalog-react`, its links use app history in the new frontend system and retain React Router navigation in the old frontend system.

### Page routers

Existing new frontend system pages retain implicit React Router v6 routing.
Route parameters, relative links and nested routes continue to work without
an immediate migration. In development, native React Router APIs and path-relative
BUI links using this fallback log a warning once per extension per app instance.
BUI links with app-absolute paths, external URLs, or empty/query/hash targets use
framework navigation without a compatibility warning. Empty targets keep the
current pathname and clear the query and fragment. Render an explicit page
adapter to migrate content that needs relative or native router APIs; pages using
only framework routing do not need an adapter.

A page that wants its library's own APIs declares an adapter by rendering one
inside its lazily loaded page component — plain React, no extension wiring:

```tsx
PageBlueprint.make({
  params: {
    path: '/catalog',
    loader: () => import('./Page').then(m => <m.Page />),
  },
});
```

The adapter belongs in the lazily loaded component module. Wrap the page's existing JSX directly; only hooks that consume this router need to be in a child beneath it.

```tsx title="./Page.tsx"
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';

export function Page() {
  return (
    <ReactRouterV6PageRouter>
      {/* Existing page JSX and local routes go here. */}
    </ReactRouterV6PageRouter>
  );
}
```

Adapters are added rather than selected, so they nest. Two routing libraries
publish two different React context objects, and an adapter inside another
adapter's content adds a second context instead of displacing the first.

Declare an adapter in the content owned by a route-bearing extension.
`PageBlueprint` and `SubPageBlueprint` are conveniences for common layouts;
ordinary extensions with `coreExtensionData.routePath` participate in the same
matched route tree. The app scopes each route-bearing extension's complete
`coreExtensionData.reactElement` output to its matched position in that tree.
This includes headers and other content outside the extension's own boundaries,
so older blueprints receive compatibility without being rebuilt. An empty route
path also establishes a scope. Extensions that do not output a route path inherit
the surrounding routing scope.

Implicit React Router v6 compatibility is supplied at these route-bearing
outputs, independently of `ExtensionBoundary`. Explicit adapters can override
that compatibility inside the output. `ExtensionBoundary` continues to provide
extension context, loading, errors, and analytics. The app also retains a root
compatibility projection for app chrome; none of these projections owns a
separate browser history.

If a matched page throws outside its own error boundaries, the app renders its
configured error display with the plugin, error, and retry action. This is separate
from the not-found page used when no route matches. Navigating to another
concrete page mount clears the previous failure without remounting healthy pages
on ordinary parameter changes.

Each parent extension still chooses how to render its children. Route matching
does not render every matching extension automatically or replace the parent
layout. Content inside a page, such as an entity card, normally uses the adapter
already supplied above it. Adding an adapter without a new route mount can
reset relative resolution to the enclosing mount, discarding route matches
created by the page's routing library.

An adapter with nothing to scope to is inert. Scoping needs a page mount and a
registered `AppHistoryApi`. With either missing the adapter renders its children
untouched and asks nothing of the surrounding app. That is part of the contract
rather than a defensive check: the old frontend system supplies neither half, so
it is what lets a plugin shipping for both systems wrap a shared component once.
It is also why a plugin's own `render()` unit tests, which stand up no app, keep
working through the wrap.

Sub-pages are ordinary routes one level below their page, and are no more
special than the page is. The framework matches them through the same route tree, and the parent
page chooses which child to render. An adapter does not need to know that
sub-pages exist. A
sub-page declares its adapter in its lazily loaded component, which scopes it to the
sub-page, because the sub-page's app node determines its routing scope. Sibling tabs
may use different libraries, or none.

A page that has sub-pages owns no content region of its own, so there is nothing
above them for a page-level adapter to wrap. Router-owned state therefore
belongs to the sub-page that declared the adapter and is rebuilt when the active
tab changes; the framework-owned page shell around it stays mounted.

Page content also stays mounted across app shell re-renders and navigation
between URLs served by the same page. This preserves local state such as open
dialogs and unfinished form input. Page headers remain visible while content
loads or displays an error.

If a page path collides with a sub-page route, the explicitly registered page
path wins regardless of installation order, and the app logs a warning. A page
root redirects to its first routed tab, so the parent page can still reach its
own tabs.

Whatever the active page or sub-page produces is opaque to any adapter around
it, and an adapter component receives only `children`. First-party adapters read
their routing scope through `RouteResolutionApi.resolvePath`, using the current
app node and an app-relative pathname. The app compiles the routing tree and
indexes node ancestry once, then shares matching results across consumers.
Concrete mount paths and route patterns do not need a separate React context
or adapter props.

Calling `resolvePath({ pathname })` returns the selected branch, ordered from
outermost to innermost. Supplying `node` limits the result to that node and its
app-tree ancestors, including routing scope inherited by extensions without a
path. Each match includes its node, concrete base path, accumulated route
pattern, decoded parameters, and whether the route contributes a path.
The pathname excludes the deployment basename and can differ from the current
location, allowing adapters to resolve navigation before React renders it.

For the steps to attach one, see [Choose a router for a page](https://backstage.io/docs/frontend-system/building-plugins/page-routers.md).

### Testing

`renderInTestApp` and `renderTestApp` from `@backstage/frontend-test-utils` drive an in-memory `AppHistoryApi` and expose it through `apis.get(appHistoryApiRef)` on the render result for navigation and location assertions. See [Testing](https://backstage.io/docs/frontend-system/building-plugins/testing.md#navigation-and-app-history) for the details.

### Limits of the model

The app root still projects React Router v6 context, because third-party chrome written for the new frontend system may read it. Legacy core-components also retain their React Router dependency.

Routing adapters supply a component-library-neutral `RoutingProvider`. Its
hook runs at each consumer's route scope and returns href creation, navigation,
and the current browser pathname. Generated hrefs and pathname include the
deployment basename; navigation accepts the original authored target. Outside
explicit or implicit page adapters, the default uses app history with strict framework semantics.

Backstage UI receives a `useNavigation` hook through `BUIProvider`. The app binds
that hook to the public `useRoutingIntegration` contract. Other component libraries can
consume the same contract without BUI dependencies or duplicated resolution.
The separate frozen V2 BUI integration retains React Router behavior for older
consumers and is preserved through nested providers.

BUI controls bind that integration to a local React Aria provider. React Aria
owns link activation and native browser behavior; BUI does not detect a routing
library or handle modified clicks itself. This integration applies to BUI controls;
plugins using React Aria directly can [compose with RouterLink](https://backstage.io/docs/frontend-system/building-plugins/page-routers.md#use-react-aria-components-directly) using the public routing APIs.

An app releases its browser history listener when its React root is torn down or a hot refresh replaces the app within the existing root. The replacement app starts its own bootstrap flow. Replaying effects for the same app in React StrictMode keeps its listener active.

A router library can block navigation that starts inside its own page, but not navigation that starts anywhere else, because `AppHistoryApi` has no shared blocker contract.

### Redirect compatibility

Configured redirects and pages share specificity ranking. A more specific page takes precedence over a broad redirect; a redirect wins an equal-pattern tie. Redirect destinations are URL templates: named parameters can be embedded in segments, and splats can appear anywhere in the path, query, or fragment. Parameter values are URL-encoded, retaining splat path separators. Trailing slashes are preserved. Omitted query and fragment components inherit the incoming values; explicitly empty components (`?` and `#`) clear them.

Deployment basename matching is case-insensitive without changing the spelling of the remaining path. When upgrading an existing React Router app, persisted browser history entries retain their user state both on reload and when reached through Back or Forward navigation. App-owned navigation state is preserved intact even when its shape resembles legacy router metadata, with or without the browser Navigation API.
