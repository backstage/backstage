> For the complete documentation index, see [llms.txt](/llms.txt)

# Building Frontend Apps

> Building frontend apps using the new frontend system

To get set up quickly with your own Backstage project you can create a Backstage App.

A Backstage App is a monorepo setup that includes everything you need to run Backstage in your own environment.

## Creating a new app

To create a new Backstage app we recommend using the `@backstage/create-app` command line, and the easiest way to run this package is with `npx`:

:::note
The create-app CLI requires a supported Node.js release, see the [prerequisites documentation](https://backstage.io/docs/getting-started.md) for all the details.
:::

```sh
# The command below creates a Backstage App inside the current folder.
# The name of the app-folder is the name that was provided when prompted.
npx @backstage/create-app@latest
```

This will create a Backstage app using the new frontend system which will be further explained in the sections below.

## The app instance

The starting point of a frontend app is the `createApp` function, which accepts a single options object as its only parameter. It is imported from `@backstage/frontend-defaults`, which is where you will find most of the common APIs for building apps.

This is how to create a minimal app:

```tsx title="in src/index.ts"
import ReactDOM from 'react-dom/client';
import { createApp } from '@backstage/frontend-defaults';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import '@backstage/ui/css/styles.css';

// Create your app instance
const app = createApp({
  // Custom features such as plugins can be installed explicitly, but they are usually
  // auto-discovered, unless `app.packages` is customized in `app-config.yaml`.
  features: [catalogPlugin],
});

// This creates a React element that renders the entire app
const root = app.createRoot();

// Just like any other React we need a root element. No server side rendering is used.
const rootEl = document.getElementById('root')!;

ReactDOM.createRoot(rootEl).render(root);
```

Note that `createRoot` returns the root element that is rendered by React. The above example is installing a catalog plugin and using default settings for the app, as no options other than the `features` array are passed to the `createApp` function.

Visit the [built-in extensions](#customize-or-override-built-in-extensions) section to see what is installed by default in a Backstage application.

For advanced bootstrap flows that need access to the app tree before the full app is finalized, see [preparing an app in phases](https://backstage.io/docs/frontend-system/architecture/app.md#preparing-an-app-in-phases).

## Configure your app

### Bind external routes

Linking routes from different plugins requires this configuration. You can do this either through a configuration file or by coding, visit [this](https://backstage.io/docs/frontend-system/architecture/routes#binding-external-route-references) page for instructions.

### Install plugins

Plugins are typically installed by adding them as dependencies of your app package and relying on feature discovery to automatically detect them. For details on how this works, including how to manually install plugins or control which packages are discovered, see [Installing Plugins](https://backstage.io/docs/frontend-system/building-apps/installing-plugins.md).

### Configure extensions individually

It is possible to enable, disable and configure extensions individually in the `app-config.yaml` config file. To get familiar with what is available for app extensions personalization, go to the [built-in extensions](https://backstage.io/docs/frontend-system/building-apps/built-in-extensions.md) documentation. For plugin customizations, we recommend that you read the instructions in each plugin's README file.

### Customize or override built-in extensions

Previously you would customize the application routes, components, apis, sidebar, etc. through the code in `App.tsx`. Now we want to allow the same thing to be achieved while writing less code and instead installing more extensions to customize your Backstage instance. See the [extension blueprints](https://backstage.io/docs/frontend-system/building-plugins/common-extension-blueprints.md) section for a list of common extension kinds that are available for you to customize and extend your application.

## Use code to customize the app at a more granular level

### Install features manually

Most plugins are installed automatically through [feature discovery](https://backstage.io/docs/frontend-system/building-apps/installing-plugins.md#feature-discovery). Manual installation is needed if your packages are not discovered automatically, either because you are not using `@backstage/cli` to build your application or because the features are defined in local modules in the app package. In order to manually install a feature, you must import it and pass it to the `createApp` function:

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
// This plugin was create as a local module in the app
import { somePlugin } from './plugins';

const app = createApp({
  features: [somePlugin],
});

export default app.createRoot();
```

:::info
You can also pass overrides to the features array, for more details, please read the [extension overrides](https://backstage.io/docs/frontend-system/architecture/extension-overrides.md) documentation.
:::

### Using an async features loader

In case you need to perform asynchronous operations before passing features to the `createApp` function, define a [feature loader](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.createFrontendFeatureLoader.html) object and pass it to the `features` option:

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';

const app = createApp({
  features: {
    getLoaderName: () => '<your-custom-features-loader-name>',
    // there is a reference to the config api in the options param
    load: async _options => {
      // returning a lazy loaded plugins and overrides array
      // could be util for module federation
      return import('./features').then(m => m.default);
    },
  },
});

export default app.createRoot();
```

### Lazy load your configuration file

In some cases we want to load our configuration from a backend server and to do so, you can pass an callback to the `configLoader` option when calling the `createApp` function, the callback should return a promise of an object with the config object:

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { getConfigFromServer } from './utils';

// Example lazy loading the app configuration
const app = createApp({
  // Returns Promise<{ config: ConfigApi }>
  configLoader: async () => {
    // Calls an async utility method that fetches the config object from the server
    const config = await getConfigFromServer();
    // Feel free to manipulate the config object before returning it
    // A common example is conditionally modify the config based on the running environment
    return { config };
  },
});

export default app.createRoot();
```

### Extension factory middleware

The `advanced.extensionFactoryMiddleware` option lets you inspect or modify
extension data as extensions are instantiated. It accepts a middleware function
or an array of middleware functions.

For example, you can log each extension's output while troubleshooting app startup:

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';

const app = createApp({
  advanced: {
    extensionFactoryMiddleware(originalFactory, { node }) {
      const output = originalFactory();
      console.debug(`Extension '${node.spec.id}' output:`, [...output]);
      return output;
    },
  },
});

export default app.createRoot();
```

The middleware calls `originalFactory()` to instantiate the extension and returns
its output. The example logs the data without changing what the extension provides
to the app.
