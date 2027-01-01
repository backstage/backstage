---
id: 01-getting-started
title: Schema-first plugins with OpenAPI (Experimental)
description: Tutorial on how to start using OpenAPI schema-first development in your plugins.
---

# Getting started with OpenAPI in your Backstage plugins

Target Audience: Plugin developers

Difficulty: Medium

## Goal

The goal of this tutorial is to give you exposure to tools that more tightly couple your OpenAPI specification and plugin lifecycle. The tools we'll be presenting were created by the OpenAPI tooling project area and allow you to create,

1. A typed `express` router that provides strong guardrails during development for input and output values. Support for query, path parameters, and request body, as well as experimental support for headers and cookies.
2. An auto-generated client to interact with your plugin's backend. Support for all request types, parameters, and body, as well as return types. Provides a low-level interface to allow more customization by higher-level libraries.
3. Validation and verification tooling to ensure your API and specification stay in sync. Includes testing against your unit tests.

## Prerequisites

### Technical Knowledge

This tutorial assumes that you're already familiar with the following,

1. How to build a Backstage plugin.
2. `Express.js` and `Typescript`
3. OpenAPI 3.1 schemas

:::note[OpenAPI Version Support]
Backstage supports both OpenAPI 3.0 and 3.1 specifications. If you have existing OpenAPI 3.0 specs, we recommend that you migrate them to 3.1. You can use `oasdiff upgrade spec.yaml` to automate this conversion. The main changes are:

- Replace `nullable: true` with `type: ['string', 'null']` or use `anyOf`/`oneOf`
- Remove `allowReserved` from path parameters (only valid on query/cookie parameters in 3.1)

:::

### Setting up

Install `@backstage/repo-tools` in the _root_ of your workspace. This package contains all OpenAPI-related commands for your plugins and will be used throughout the tutorial.

For breaking change detection (`package schema openapi diff`), you also need the `oasdiff` CLI installed on your system. See the [oasdiff installation instructions](https://github.com/oasdiff/oasdiff#installation).

Further, a `java` binary has to be available on your PATH.

## Storing your OpenAPI specification

You should create a new folder, `src/schema` in your backend plugin to store your OpenAPI (and any other) specifications. For example, if you're adding a specification to the catalog plugin, you would add a `src/schema` folder to `plugins/catalog-backend`, making a `plugins/catalog-backend/src/schema` directory. This directory should have an `openapi.yaml` file inside.

> Currently, only the `.yaml` extension is supported, not `.yml`.

## Validating your spec

After writing your `openapi.yaml`, you can validate that it is a structurally valid OpenAPI 3.x document by running the following command from your plugin directory:

```bash
yarn backstage-repo-tools package schema openapi validate
```

This checks that the spec parses correctly and conforms to the OpenAPI specification. It is a good idea to run this before generating any code from the spec.

For style and best-practice linting, you can additionally run:

```bash
yarn backstage-repo-tools repo schema openapi lint
```

## Generating a typed express router from a spec

Run `yarn backstage-repo-tools package schema openapi generate --server` from the directory with your plugin. This will create a `spec.ts` file in the `src/schema/openapi/generated` directory that contains the OpenAPI schema, and a `router.ts` file with a factory function for a generated express router with types that match your schema.

You should add this command to your `package.json` for future use and you can combine both the server generation and the client generation below like so, `yarn backstage-repo-tools package schema openapi generate --server --client-package <clientPackageDirectory>`

Generated code is not formatted with Prettier, only ESLint automatic fixes are applied. Add `**/src/schema/openapi/generated/**` to your root `.prettierignore` so that Prettier doesn't rewrite the generated files.

Use it like so, update your `router.ts` or `createRouter.ts` file with the following content,

```diff
+ import { createOpenApiRouter } from '../schema/openapi';
- import Router from 'express-promise-router';

...
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
+ const router = await createOpenApiRouter();
- const router = Router();
```

## Generating a typed client from a spec

From your current backend plugin directory, run `yarn backstage-repo-tools package schema openapi generate --client-package <plugin-client-directory>`. `<plugin-client-directory>` is a new directory and npm package that you should create. The general pattern is to add a new entry point to your plugin's common package, `plugins/<plugin-name>-common/client`. You should add this command to your `package.json` for future use.

The generated client will have a directory `src/schema/openapi/generated` that exports the `<PluginId>Client` class, named after the title of your spec, which is normally your plugin ID (for example `CatalogClient`), and all generated types. The frontend and backend clients (`CatalogFrontendClient` and `CatalogBackendClient`) are generated only when you pass `--client-runtimes frontend` or `--client-runtimes backend`. See [the client generation docs](./generate-client.md#choosing-a-client) for which one to use. You can use the client like so,

```diff
+ import { CatalogClient as GeneratedCatalogClient } from '../schema/openapi/generated';

export class CatalogClient implements CatalogApi {
+ private readonly apiClient: GeneratedCatalogClient;

  constructor(options: {
    discoveryApi: { getBaseUrl(pluginId: string): Promise<string> };
    fetchApi?: { fetch: typeof fetch };
  }) {
+    this.apiClient = new GeneratedCatalogClient(options);
  }
  ...
```

usage of the types will depend on your type names.

You should be able to use one of the generated clients out of the box for your API needs. For full customization, you can use a wrapper around the generated client to adjust the flavour of your clients.

For more information, see [the docs](./generate-client.md).

## Keeping generated code up to date

Each `generate` command writes an `.openapi-manifest.json` file into the `src/schema/openapi/generated` directory. The manifest records the spec, the generator version and templates, and the generated files. Commit it together with the generated code.

Running `yarn backstage-repo-tools repo schema openapi validate` uses the manifest to fail when the `openapi.yaml` has changed since the code was generated, or when a generated file was edited, added or removed by hand. The error includes the `generate` command that fixes it. A missing manifest disables manifest-based drift checks and produces a warning; the existing spec validation still runs. A different generator version or templates also produces a warning, but does not suppress drift errors. Regenerate the code to clear these warnings.

## Validating your spec with test traffic

Add the test utilities package as a development dependency of your plugin:

```bash
yarn --cwd plugins/<your-plugin>-backend add --dev @backstage/backend-openapi-test-utils
```

Then add the following lines to your `createRouter.test.ts` or `router.test.ts` file,

```diff
+ import { wrapServer } from '@backstage/backend-openapi-test-utils';
+ import type { Server } from 'node:http';

...

describe('createRouter', () => {
- let app: express.Express;
+ let app: Server;

...

- app = express().use(router);
+ app = await wrapServer(express().use(router));
```

This sets up a proxy that captures all requests and responses and validates them against your OpenAPI spec during tests. Any mismatches between your spec and actual API behavior will be reported as test failures.

For more information, see [the docs](./test-case-validation.md).
