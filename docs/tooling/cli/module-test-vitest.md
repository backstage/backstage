---
id: module-test-vitest
title: Vitest Test Module
description: Run package tests with Vitest instead of Jest.
---

The Vitest test module (`@backstage/cli-module-test-vitest`) runs the tests of
a package with [Vitest](https://vitest.dev) instead of Jest. The module is
experimental. It requires Vitest 5.1 or later and Node.js 22.12 or later.

Installing the module does not change how tests run until a package opts in.
A package with a `vitest.config.*` file in its directory runs `package test`
with Vitest. All other packages keep using the [Test Module](./module-test.md)
and Jest, so you can move packages to Vitest one at a time.

## Set up a package

1. Add the module and Vitest to the root `package.json` of your project, so
   that the Backstage CLI loads the module:

   ```shell
   yarn add --dev @backstage/cli-module-test-vitest vitest
   ```

   Also list `@backstage/cli-defaults` in the root `package.json`, if it is not
   there. When the root `package.json` lists a CLI module, the CLI loads only
   the listed modules, so the other commands are not available without it.

1. Add the module and Vitest to the package, because its Vitest configuration
   and tests import them:

   ```shell
   yarn --cwd plugins/<plugin-id> add --dev @backstage/cli-module-test-vitest vitest
   ```

1. Create `vitest.config.ts` in the package directory:

   ```ts title="plugins/<plugin-id>/vitest.config.ts"
   import { createVitestConfig } from '@backstage/cli-module-test-vitest/config';

   export default createVitestConfig(__dirname);
   ```

1. Change the tests to use Vitest. See [Move tests from Jest](#move-tests-from-jest).

Keep `backstage-cli package test` as the `test` script of the package. The CLI
uses the Vitest configuration file to select Vitest.

## Configuration

`createVitestConfig` gives a package the same defaults as the Jest
configuration of the Backstage CLI:

- Tests are the `*.test.*` files in the `src` directory.
- Packages with the `frontend`, `web-library`, `common-library`,
  `frontend-plugin`, and `frontend-plugin-module` roles run in a `jsdom`
  environment. All other packages run in a Node.js environment. Install
  `jsdom` for frontend packages.
- The test APIs, such as `describe`, `it`, and `expect`, are available as
  globals.
- The file `src/setupTests.*` runs before the tests, if it exists.
- You can import YAML files in tests.

Set `rejectFrontendNetworkRequests` to make network requests fail in the tests
of frontend packages:

```ts title="vitest.config.ts"
export default createVitestConfig(__dirname, {
  rejectFrontendNetworkRequests: true,
});
```

To change other options, merge your own configuration with `mergeConfig`:

```ts title="vitest.config.ts"
import { mergeConfig } from 'vitest/config';
import { createVitestConfig } from '@backstage/cli-module-test-vitest/config';

export default mergeConfig(createVitestConfig(__dirname), {
  test: { testTimeout: 10_000 },
});
```

## Move tests from Jest

The [Vitest migration guide](https://vitest.dev/guide/migration#jest) lists
the differences between Jest and Vitest. These changes apply to most Backstage
packages:

- Import `vi` from `vitest` and use it in place of the `jest` global, for
  example `vi.fn()` and `vi.mock()`. Vitest moves calls to `vi.mock()` above
  the imports, but it does not do this for `jest.mock()`. For this reason,
  `jest.mock()` and `jest.unmock()` throw an error in Vitest.
- Import mock types such as `Mocked` and `MockedFunction` from `vitest` in
  place of `jest.Mocked` and `jest.MockedFunction`.
- Replace `jest.requireActual()` with `await vi.importActual()` in an `async`
  mock factory.
- Replace `jest.setTimeout()` with `vi.setConfig({ testTimeout })`.
- Vitest clears the calls of all mocks before each test.

The Backstage test utility packages, such as `@backstage/test-utils` and
`@backstage/backend-test-utils`, create their mocks with the `jest` global.
To let them work in Vitest, the module defines a `jest` global that uses `vi`.

## package test

Run the tests of a package with Vitest. The command forwards its arguments to
Vitest. Vitest runs in watch mode, unless the `CI` environment variable is set or
the terminal is not interactive.
A package without tests passes.

```text
Usage: backstage-cli package test [...filters] [options]
```

## repo run test

`repo run test` runs `package test` in each package in a separate process. Each
package uses the test runner that its configuration selects. See
[repo run test](./module-test.md#repo-run-test).

## repo test

`repo test` runs Jest only. It skips packages with a Vitest configuration and
prints their names. Use `repo run test` to test all packages.
