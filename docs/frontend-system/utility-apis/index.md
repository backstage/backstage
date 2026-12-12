> For the complete documentation index, see [llms.txt](/llms.txt)

# Utility APIs

> Working with Utility APIs in the New Frontend System

As described [in the architecture section](https://backstage.io/docs/frontend-system/architecture/utility-apis.md), utility APIs are pieces of shared functionality - interfaces that can be requested by plugins to use. They are defined by a TypeScript interface as well as a reference (an "API ref") used to access its implementation. They can be provided both by plugins and the core framework, and are themselves [extensions](https://backstage.io/docs/frontend-system/architecture/extensions.md) that can accept inputs, be declaratively configured in your app-config, or transparently be replaced entirely with custom implementations that fulfill the same contract.

## Creating utility APIs

> For details, [see the main article](https://backstage.io/docs/frontend-system/utility-apis/creating.md).

Backstage apps, plugins, and the core Backstage framework can all expose utility APIs for general use.

Some are available out of the box, such as the API for reading app configuration. Some are provided by third party plugins, such as the catalog client API that both the catalog itself and your own code can leverage to talk to the catalog backend. Some, you may create yourself and make available inside your Backstage instance for use within your private ecosystem of plugins.

[The main article](https://backstage.io/docs/frontend-system/utility-apis/creating.md) describes the process of creating and exposing utility APIs of your own, for sharing functionality or configurability across plugins and apps.

## Consuming utility APIs

> For details, [see the main article](https://backstage.io/docs/frontend-system/utility-apis/consuming.md).

Once utility APIs are created, there are a few ways that they can be accessed to be consumed.

Some utility APIs in turn depend on other utility APIs. This powerful composability lets you leverage already-written reusable pieces. In particular, you may want to rely on Backstage's framework-provided APIs e.g. for reading app configuration and many other use cases. Sometimes you request utility APIs inside your React components, e.g. for accessing i18n strings, or emitting analytics events.

These are described in detail in [the main article](https://backstage.io/docs/frontend-system/utility-apis/consuming.md)

## Configuring utility APIs

> For details, [see the main article](https://backstage.io/docs/frontend-system/utility-apis/configuring.md).

Most utility APIs are usable directly without any configuration. But they are proper extensions, and can therefore have their implementations entirely swapped out by your app for advanced use cases. They can also be built with the ability to configured in your app-config, or to have inputs that extend their functionality.

These cases are all described in [the main article](https://backstage.io/docs/frontend-system/utility-apis/configuring.md).

## Testing with utility APIs

> For details, [see the main article](https://backstage.io/docs/frontend-system/utility-apis/testing.md).

When testing frontend components and extensions, you often need to provide mock implementations of the utility APIs they depend on. The `@backstage/frontend-test-utils` package provides the `mockApis` namespace with ready-made mocks for all core utility APIs, which can be passed to test utilities like `renderInTestApp` and `TestApiProvider`.

These are described in detail in [the main article](https://backstage.io/docs/frontend-system/utility-apis/testing.md).

## Migrating from the old frontend system

If you want to learn how to migrate your own utility APIs from the old frontend system to the new one, that's described in the [Migrating APIs guide](https://backstage.io/docs/frontend-system/building-plugins/migrating.md#migrating-apis).
