---
id: testing
title: Testing Backend Plugins and Modules
sidebar_label: Testing
description: Learn how to test your backend plugins and modules
---

Utilities for testing backend plugins and modules are available in
`@backstage/backend-test-utils`. This section describes those facilities.

## Testing Backend Plugins and Modules

To facilitate testing of backend plugins and modules, the
`@backstage/backend-test-utils` package provides a `startTestBackend` function
which starts up an entire backend harness, complete with a number of mock
services. You can then provide overrides for services whose behavior you need to
adjust for the test run. The function also accepts a number of _features_ (a
collective term for backend [plugins](../architecture/04-plugins.md) and
[modules](../architecture/06-modules.md)), that are the subjects of the test.

The function returns an HTTP server instance which can be used together with
e.g. `supertest` to easily test the actual REST service surfaces of plugins who
register routes with [the HTTP router service API](../core-services/01-index.md).

```ts
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import request from 'supertest';
import { myPlugin } from './plugin.ts';

describe('myPlugin', () => {
  it('can serve values from config', async () => {
    const fakeConfig = { myPlugin: { value: 7 } };
    const mockLogger = mockServices.logger.mock();

    const { server } = await startTestBackend({
      features: [
        myPlugin(),
        mockServices.rootConfig.factory({ data: fakeConfig }),
        mockLogger.factory,
      ],
    });

    const response = await request(server).get('/api/example/get-value');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ value: 7 });
    expect(mockLogger.info).toHaveBeenCalledWith('Starting myPlugin');
  });
});
```

This example shows how to access the mock service factories and
pass options to them, which will override the default mock services.

The returned server also has a `port()` method which returns the dynamically
bound listening port. You can use this to perform lower level network
interactions with the running test service.

### mock services

The [`mockServices`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html) object from `@backstage/backend-test-utils` provides service factory functions, and mocks for all core services that you can use to verify interactions between plugin and services.

All mock services provide a factory function that is sufficient for most tests. Here's an example:

```ts
const fakeConfig = { myPlugin: { value: 7 } };
const { server } = await startTestBackend({
  features: [
    // Will provide access to the default urlReaders automatically.
    mockServices.urlReader.factory(),
    // Some factories accept options, in this example we provide some fake config.
    mockServices.rootConfig.factory({ data: fakeConfig }),
  ],
});
```

There might be situations where you want to mock a service implementation to verify interactions, in those cases you can use the `mock` function to get a mock object that you can interact with. Here's an example:

```ts
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { myPlugin } from './plugin.ts';

describe('myPlugin', () => {
  it('should call use UrlReader', async () => {
    const mockReader = mockServices.urlReader.mock();

    await startTestBackend({
      features: [myPlugin(), mockReader],
    });

    expect(mockReader.readUrl).toHaveBeenCalledWith('https://backstage.io');
  });

  it('should call use UrlReader again', async () => {
    const partialImpl = jest.fn();
    await startTestBackend({
      features: [
        myPlugin(),
        // You could also supply partial implementations to the mock function.
        mockServices.urlReader.mock({ readUrl: partialImpl }),
      ],
    });
    expect(partialImpl).toHaveBeenCalledWith('https://backstage.io');
  });
});
```

Available services:

- [`auth`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#auth)
- [`cache`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#cache)
- [`database`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#database)
- [`discovery`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#discovery)
- [`events`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#events)
- [`httpAuth`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#httpAuth)
- [`httpRouter`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#httpRouter)
- [`lifecycle`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#lifecycle)
- [`logger`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#logger)
- [`permissions`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#permissions)
- [`rootConfig`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootConfig)
- [`rootHealth`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootHealth)
- [`rootHttpRouter`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootHttpRouter)
- [`rootLifecycle`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootLifecycle/)
- [`rootLogger`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootLogger/)
- [`scheduler`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#scheduler/)
- [`urlReader`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#urlReader/)
- [`userInfo`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#userInfo/)

## Testing Remote Service Interactions

If your backend plugin or service interacts with external services using HTTP
calls, we recommend leveraging the `msw` package to intercept actual outgoing
requests and return mock responses. This lets you stub out remote services
rather than the local clients, leading to more thorough and robust tests. You
can read more about how it works [in their documentation](https://mswjs.io/).

The `@backstage/backend-test-utils` package exports a `registerMswTestHooks`
function which ensures that the correct `jest` lifecycle hooks are invoked to
set up and tear down your `msw` instance, and enables the option that completely
rejects requests that don't match one of your mock rules. This ensures that your
tests cannot accidentally leak traffic into production from tests.

Example:

```ts
import { registerMswTestHooks } from '@backstage/backend-test-utils';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

describe('read from remote', () => {
  const worker = setupServer();
  registerMswTestHooks(worker);

  it('should auth and read successfully', async () => {
    expect.assertions(1);

    worker.use(
      http.get('https://remote-server.com/api/v3/foo', ({ request }) => {
        expect(request.headers.get('authorization')).toBe('Bearer fake');
        return HttpResponse.json({ value: 7 }, { status: 200 });
      }),
    );

    // exercise your plugin or service as usual, with real clients
  });
});
```

## Testing Database Interactions

The `@backstage/backend-test-utils` package includes facilities for testing your
plugins' interactions with databases, including spinning up `testcontainers`
powered Docker images with real database engines to connect to.

The base setup for such a test could look as follows:

```ts
// MyDatabaseClass.test.ts
import { TestDatabaseId, TestDatabases } from '@backstage/backend-test-utils';
import { MyDatabaseClass, type FooTableRow } from './MyDatabaseClass';

describe('MyDatabaseClass', () => {
  // Change this to the set of constants that you actually actively intend to
  // support. This create call must be made inside a describe block. Make sure
  // to create only one TestDatabases instance per file, since spinning up
  // "physical" databases to test against is much costlier than creating the
  // "logical" databases within them that the individual tests use.
  const databases = TestDatabases.create({
    ids: ['POSTGRES', 'SQLITE_3', 'MYSQL_8'],
  });

  // Just an example of how to conveniently bundle up the setup code
  async function createSubject(databaseId: TestDatabaseId) {
    const knex = await databases.init(databaseId);
    const subject = new MyDatabaseClass({ database: knex });
    await subject.runMigrations();
    return { knex, subject };
  }

  describe('foo', () => {
    // Easily run the exact same test onto all supported databases
    it.each(databases.eachSupportedId())(
      'should run foo on %p',
      async databaseId => {
        const { knex, subject } = await createSubject(databaseId);
        // raw knex is available for underlying manipulation
        await knex<FooTableRow>('foo').insert({ value: 2 });
        // drive your system under test as usual
        await expect(subject.foos()).resolves.toEqual([{ value: 2 }]);
      },
    );
  });
});
```

If you want to pass the test database instance into backend plugins or services,
you can supply it in the form of a mock instance of `coreServices.database` to
your test database.

```ts
const { knex, subject } = await createSubject(databaseId);
const { server } = await startTestBackend({
  features: [myPlugin(), mockServices.database.factory({ knex })],
});
```

To run PostgreSQL tests without Docker, add `embedded-postgres` as a development
dependency in the plugin package or at the workspace root.

For each PostgreSQL ID, such as `POSTGRES_18`, `TestDatabases` first uses its
configured connection string. Otherwise it looks for an installed embedded
package with the same PostgreSQL major version. If no match is available, the
tests use Docker when enabled or skip that ID when Docker is disabled. If you
requested the ID through `ids` or `TestDatabases.setDefaults` and an installed
embedded package has a different major version, the skip is logged as a
warning. This can happen after you add a newer ID without installing a matching
package.
If a matching package is selected but fails to load or start, the test fails.
For a missing native binary, check that the package supports your platform and
its optional dependencies are installed.

PostgreSQL can't run as root. When tests run as root, for example in a CI
container, the embedded server runs as the existing `postgres` or `nobody` user
instead. That user must be able to read Node.js, your checkout and its
`node_modules`, so keep them outside `/root`. If neither user exists, the test
fails with an error.

On Linux, `embedded-postgres` needs library links that its install script
creates. If your package manager blocks install scripts, use a version that ends
in `beta.19` or later. The links are then created when the database first starts,
which requires write access to `node_modules`. If the tests run as root, allow
the install scripts of the `@embedded-postgres` packages instead, since the
`postgres` or `nobody` user usually can't write there.

Packages are resolved from the test file. Install `embedded-postgres` at the
workspace root to manage the version centrally, or in a plugin to override it.

To test multiple PostgreSQL versions side by side, install the additional
versions under npm aliases named `embedded-postgres-<major>`. For example:

```json
{
  "devDependencies": {
    "embedded-postgres": "18.6.0-beta.19",
    "embedded-postgres-16": "npm:embedded-postgres@16.15.0-beta.19"
  }
}
```

Select the versions in a test file or set a default for the package in its Jest
setup file:

```ts
TestDatabases.setDefaults({
  ids: ['POSTGRES_18', 'POSTGRES_16'],
});
```

The `POSTGRES` ID stands for the newest and the oldest PostgreSQL versions that
Backstage supports, currently `POSTGRES_18` and `POSTGRES_14`, following the
[versioning policy](../../overview/versioning-policy.md#postgresql-releases).
When you upgrade Backstage and the supported range moves, your tests move with
it. Use specific IDs such as `POSTGRES_16` to test other versions.

An explicit `ids` list in `create` overrides `setDefaults`. Without configured
IDs, tests run against all available databases, including SQLite. Docker is
enabled by default in CI. For a given PostgreSQL major, a matching
`embedded-postgres-<major>` alias takes precedence over `embedded-postgres`.

If you do not want or are unable to use docker based database engines, e.g. if
your CI environment is able to supply databases natively, the `TestDatabases`
support custom connection strings through the use of environment variables that
it'll take into account when present.

- `BACKSTAGE_TEST_DATABASE_POSTGRES17_CONNECTION_STRING`
- `BACKSTAGE_TEST_DATABASE_POSTGRES13_CONNECTION_STRING`
- `BACKSTAGE_TEST_DATABASE_MYSQL8_CONNECTION_STRING`

`TestDatabases` creates databases as your tests ask for them, and drops them
when the test file finishes. In PostgreSQL, every `DROP DATABASE` waits for an
immediate checkpoint, which writes all changed data on the server to disk and
waits for it to be synced. With many parallel test workers, these checkpoints
can take tens of seconds each and make the `afterAll` hooks time out. The Docker
based engines avoid this by keeping their data in memory. If you supply your own
PostgreSQL server for tests, turn off durability on it, since the data is thrown
away anyway.

Only do this on a dedicated PostgreSQL server that holds nothing but disposable
test data, such as a CI service container. `ALTER SYSTEM` changes the setting
for every database on the server, and with `fsync` off an operating system
crash or power failure can corrupt all of them beyond repair. Never use these
settings on a shared development or production server.

```sql
ALTER SYSTEM SET fsync = off;
ALTER SYSTEM SET synchronous_commit = off;
ALTER SYSTEM SET full_page_writes = off;
SELECT pg_reload_conf();
```

You could instead keep the data directory on a `tmpfs`, but then the test
databases use memory, which can run out on CI machines that also run many test
workers.

## Testing Service Factories

To facilitate testing of service factories, the `@backstage/backend-test-utils`
package provides a `ServiceFactoryTester` helper that lets you instantiate services
in a controlled context.

The following example shows how to test a service factory where we also provide
a mocked implementation of the `rootConfig` service.

```ts
import {
  mockServices,
  ServiceFactoryTester,
} from '@backstage/backend-test-utils';
import { myServiceFactory } from './myServiceFactory.ts';

describe('myServiceFactory', () => {
  it('should provide value', async () => {
    const fakeConfig = { myConfiguredValue: 7 };

    const tester = ServiceFactoryTester.from(myServiceFactory, {
      dependencies: [mockServices.rootConfig.factory({ data: fakeConfig })],
    });

    const myService = await tester.get('test-plugin');

    expect(myService.getValue()).toBe(7);
  });
});
```

The service factory tester also provides mocked implementations of the majority
of all core services by default.
