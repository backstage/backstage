> For the complete documentation index, see [llms.txt](/llms.txt)

# Frontend Routes

> Frontend routes

## Introduction

Each Backstage plugin is an isolated piece of functionality that doesn't typically communicate directly with other plugins. In order to achieve this, there are many parts of the frontend system that provide a layer of indirection for cross-plugin communication, and the routing system is one of them.

The Backstage routing system makes it possible to implement navigation across plugin boundaries, without each individual plugin knowing the concrete path or location of other plugins in the routing hierarchy, or even its own. This is achieved through the concept of route references, which are opaque reference values that can be shared and used to create concrete links to different parts of an app. The route ref paths can be configured both at plugin level (by plugin developers) and at the app level (by integrators). It is up to plugin developers to create route references for any page content in their plugin that they want it to be possible to link to or from.

How a route reference becomes a concrete URL:

```mermaid
flowchart LR
  A["Plugin page"] -->|"useRouteRef"| B["ExternalRouteRef"]
  B -->|"bound at app startup"| C["Target RouteRef"]
  C -->|"mount path resolved at runtime"| D["Concrete URL"]
  D --> A
```

## Route references

Plugin developers create a `RouteRef` to expose a path in Backstage's routing system. You will see below how routes are defined programmatically, but before diving into code, let us explain how to configure them at the app level. Although plugin developers choose a default route path for the routes their plugin provides, paths are configurable, so app integrators can set a custom path to a route whenever they like.

There are three types of route references: regular, sub-, and external routes. The following sections cover the concept and code definition for each.

### Creating a route reference

Route references, also known as _absolute_ or _regular_ routes, are created as follows:

```tsx title="plugins/catalog/src/routes.ts"
import { createRouteRef } from '@backstage/frontend-plugin-api';

// Creates a route reference, which is not yet associated with any plugin page
export const indexRouteRef = createRouteRef();
```

Note that you often want to create the route references themselves in a different file than the one that creates the plugin instance, for example a top-level `routes.ts`. This is to avoid circular imports when you use the route references from other parts of the same plugin.

Route refs do not have any behavior themselves. They are an opaque value that represents route targets in an app, which are bound to specific paths at runtime. Their role is to provide a level of indirection to help link together different pages that otherwise wouldn't know how to route to each other.

### Providing route references to plugins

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

It may seem unclear why the `routes` option is needed when the route has already been passed to the extension. The option makes it possible for other plugins to route to our page, which is explained in detail in the [binding routes](#binding-external-route-references) section.

### Defining references with path parameters

Route references optionally accept a `params` option, which will require the listed parameter names to be present in the route path. Here is how you create a reference for a route that requires a `kind`, `namespace` and `name` parameters, like in this path `/entities/:kind/:namespace/:name`:

```tsx title="plugins/catalog/src/routes.ts"
import { createRouteRef } from '@backstage/frontend-plugin-api';

export const detailsRouteRef = createRouteRef({
  // The parameters that must be included in the path of this route reference
  // highlight-next-line
  params: ['kind', 'namespace', 'name'],
});
```

### Using a route reference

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

The details page can get the parameters from the URL like this:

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

## External route references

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

With this binding in place, `useRouteRef(createComponentExternalRouteRef)` within the Catalog plugin creates a link to whatever path the Scaffolder create component page is mounted at. Note that there is no direct dependency between the Catalog plugin and Scaffolder, that is, we are not importing the `createComponentExternalRouteRef` from the Scaffolder package.

Finally, provide the page and external route via the plugin:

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

### Binding external route references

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

This indirection is particularly useful for open source plugins that need to provide flexibility in how they are integrated. For plugins that you build internally for your own Backstage application, you can choose to use direct imports or even concrete route path strings directly. Although there can be some benefits to using the full routing system even in internal plugins: it can help you structure your routes, and as you will see further down it also helps you manage route parameters.

### Default targets for external route references

It is possible to define a default target for an external route reference, potentially removing the need to bind the route in the app. This reduces the need for configuration when installing new plugins through providing a sensible default. It is of course still possible to override the route binding in the app, as long as the external route ref is exported via the `externalRoutes` property of the plugin instance.

The default target uses the same syntax as the route binding configuration, and will only be used if the target plugin and route exist. For example, this is how the catalog can define a default target for the create component external route in a way that removes the need for the binding in the previous example:

```tsx title="plugins/catalog/src/routes.ts"
import { createExternalRouteRef } from '@backstage/frontend-plugin-api';

export const createComponentExternalRouteRef = createExternalRouteRef({
  // highlight-next-line
  defaultTarget: 'scaffolder.createComponent',
});
```

## Sub-route references

The last kind of route ref that can be created is a `SubRouteRef`, which can be used to create a route ref with a fixed path relative to an absolute `RouteRef` or another `SubRouteRef`. They are useful if you have a page that internally is mounted at a sub-route of a page extension component, and you want other plugins to be able to route to that page. And they can be a useful utility to handle routing within a plugin itself as well.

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

There are substantial differences between creating sub-routes and regular or external routes because sub-routes are associated with regular routes, and the sub-route path must be specified. The path string must include the parameters if this sub-route has them:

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
Router context, provided by a
[page router](https://backstage.io/docs/frontend-system/building-plugins/page-routers.md). Existing v6 pages retain
implicit compatibility; an explicit page router in the lazy page component
migrates away from that fallback.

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
      {/* Linking to the details sub-route */}
      {/* highlight-start */}
      {pathname === getIndexPath?.() ? (
        <a
          {/* Setting the details sub-route params */}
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
      {/* Registering the details sub-route */}
      <Routes>
        {/* highlight-next-line */}
        <Route path={detailsSubRouteRef.path} element={<DetailsPage />} />
      </Routes>
    </div>
  );
};
```

This is how you can get the parameters of a sub-route URL. Read them from the
route ref rather than from React Router: `useRouteRefParams` answers from the
framework, so it works whether or not the page declared a page router, and it
is typed by the sub-route's own path.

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

Finally, see how a plugin can provide sub-routes. Because `IndexPage` builds a
React Router `<Routes>` tree, the page declares a React Router page router by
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

The page router is imported by `IndexPage`, so it loads with the page component. The blueprint only loads that component.

## Route aliases — overriding routed extensions in modules

It is possible to [override extensions of a plugin using a module](https://backstage.io/docs/frontend-system/architecture/extension-overrides.md#creating-a-frontend-module). In some cases the extension you're overriding may require a route reference. You could import the plugin instance and access it via the `routes` property, but this creates a direct dependency on the plugin and risks leading to package duplication issues that would also break the route reference.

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

## Framework routing

Route refs are resolved by the framework's own routing, which works on every
page, with or without a routing library. Most pages need no routing library at
all.

Pages that do want their routing library's own APIs render a page router
inside their own content.

For the framework's routing semantics — app history and snapshots, framework
navigation hooks, page mounting and errors, and redirect rules — see
[App History and Framework Routing](https://backstage.io/docs/next/frontend-system/architecture/app-history.md). For choosing and
declaring a page router, see
[Choose a Router for a Page](https://backstage.io/docs/frontend-system/building-plugins/page-routers.md). For
testing navigation in plugins, see
[Testing](https://backstage.io/docs/frontend-system/building-plugins/testing.md#navigation-and-app-history).
