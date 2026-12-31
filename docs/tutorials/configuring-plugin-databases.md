---
id: configuring-plugin-databases
title: Configuring Plugin Databases
description: Guide on how to configure Backstage databases.
---

This guide covers a variety of production persistence use cases which are
supported out of the box by Backstage. The database manager allows the developer
to set the client and database connection details on a per plugin basis in
addition to the base client and connection configuration. This means that you
can use a SQLite 3 in-memory database for a specific plugin whilst using
PostgreSQL for everything else and so on.

By default, Backstage uses automatically created databases for each plugin whose
names follow the `backstage_plugin_<pluginId>` pattern, e.g.
`backstage_plugin_auth`. You can configure a different database name prefix for
use cases where you have multiple deployments running on a shared database
instance or cluster.

With infrastructure defined as code or data (Terraform, AWS CloudFormation,
etc.), you may have database credentials which lack permissions to create new
databases or you do not have control over the database names. In these
instances, you can set the database connection configuration on a
[per plugin basis](#connection-configuration-per-plugin).

Backstage supports all of these use cases with the `DatabaseManager` provided by
`@backstage/backend-common`. We will now cover how to use and configure
Backstage's databases.

## Prerequisites

### Dependencies

Please ensure the appropriate database drivers are installed in your `backend`
package. If you intend to use both PostgreSQL and SQLite, you can install
both of them.

Install pg if you need PostgreSQL:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add pg
```

Install SQLite 3 if you intend to set it as the client:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add better-sqlite3
```

From an operational perspective, you only need to install drivers for clients
that are actively used.

## Configuration

You should set the base database client and connection information in your
`app-config.yaml` (or equivalent) file. The base client and configuration is
used as the default which is extended for each plugin with the same or unset
client type. If a client type is specified for a specific plugin which does not
match the base client, the configuration set for the plugin will be used as is
without extending the base configuration.

Client type and configuration for plugins need to be defined under
**`backend.database.plugin.<pluginId>`**. As an example, `catalog` is the
`pluginId` for the catalog plugin and any configuration defined under that block
is specific to that plugin. We will now explore more detailed example
configurations below.

### Minimal In-Memory Configuration

In the example below, we are using `better-sqlite3` in-memory databases for all
plugins. You may want to use this configuration for testing or other non-durable
use cases.

```yaml
backend:
  database:
    client: better-sqlite3
    connection: ':memory:'
```

### PostgreSQL

The example below uses PostgreSQL (`pg`) as the database client for all plugins.
The `auth` plugin uses a user defined database name instead of the automatically
generated one which would have been `backstage_plugin_auth`.

```yaml
backend:
  database:
    client: pg
    connection:
      host: some.example-pg-instance.tld
      user: postgres
      password: password
      port: 5432
    plugin:
      auth:
        connection:
          database: pg_auth_set_by_user
```

### Custom Database Name Prefix

The configuration below uses `example_prefix_` as the database name prefix
instead of `backstage_plugin_`. Plugins such as `auth` and `catalog` will use
databases named `example_prefix_auth` and `example_prefix_catalog` respectively.

```yaml
backend:
  database:
    client: pg
    connection:
      host: some.example-pg-instance.tld
      user: postgres
      password: password
      port: 5432
    prefix: 'example_prefix_'
```

### PostgreSQL Schema Division Per Plugin

PostgreSQL can use `pluginDivisionMode: schema` to keep plugin tables in
separate schemas in a shared database. A plugin can override the global division
mode when it needs to use a separate database with an existing schema layout.

In this example, most plugins use schemas in the shared `backstage` database.
The `external-data` plugin uses its separately managed `external_data` database
without a plugin schema search path.

```yaml
backend:
  database:
    client: pg
    pluginDivisionMode: schema
    connection:
      host: some.example-pg-instance.tld
      user: postgres
      password: password
      database: backstage
    plugin:
      external-data:
        pluginDivisionMode: database
        ensureExists: false
        connection:
          host: external.example-pg-instance.tld
          database: external_data
```

The plugin-level `pluginDivisionMode` takes precedence over the global setting.
If a plugin uses schema mode, its connection must include a database name.

:::caution
Setting `ensureExists: false` is recommended for separately managed databases.
Otherwise, Backstage attempts to create the plugin database using the base
database connection rather than the plugin connection. Changing the division
mode does not migrate data or modify existing database schemas.
:::

### Connection Configuration Per Plugin

Both `auth` and `catalog` use connection configuration with different
credentials and database names. This type of configuration can be useful for
environments with infrastructure as code or data which may provide randomly
generated credentials and/or database names.

```yaml
backend:
  database:
    client: pg
    connection: 'postgresql://some.example-pg-instance.tld:5432'
    plugin:
      auth:
        connection: 'postgresql://fort:knox@some.example-pg-instance.tld:5432/unwitting_fox_jumps'
      catalog:
        connection: 'postgresql://bank:reserve@some.example-pg-instance.tld:5432/shuffle_ransack_playback'
```

### PostgreSQL and SQLite 3

The example below uses PostgreSQL (`pg`) as the database client for all plugins
except the `auth` plugin which uses `better-sqlite3`. As the `auth` plugin's client
type is different from the base client type, the connection configuration for
`auth` is used verbatim without extending the base configuration for PostgreSQL.

```yaml
backend:
  database:
    client: pg
    connection: 'postgresql://foo:bar@some.example-pg-instance.tld:5432'
    plugin:
      auth:
        client: better-sqlite3
        connection: ':memory:'
```

### MySQL

Install the MySQL driver in your `backend` package:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add mysql2
```

The example below uses MySQL (`mysql2`) as the database client for all plugins.
If you connect to MySQL 8 or later without TLS, and the database user
authenticates with `caching_sha2_password`, `mysql2` 3.26 and later require
you to set `allowPublicKeyRetrieval` so that the client can fetch the server's
public key. Prefer TLS where you can, because without it a malicious server or
proxy can supply its own key.

```yaml
backend:
  database:
    client: mysql2
    connection:
      host: some.example-mysql-instance.tld
      user: backstage
      password: password
      port: 3306
      allowPublicKeyRetrieval: true
```

## Check Your Databases

The `DatabaseManager` will attempt to create the databases if they do not exist.
If you have set credentials per plugin because the credentials in the base
configuration do not have permissions to create databases, you must ensure they
exist before starting the service. The service will not be able to create them,
it can only use them.

### Privileges

As Backstage attempts to check if the database exists, you may need to grant
privileges to list or show databases for a given user. For PostgreSQL, you would
grant the following:

```sql
GRANT SELECT ON pg_database TO some_user;
```

MySQL:

```sql
GRANT SHOW DATABASES ON *.* TO some_user;
```

The mechanisms in this guide should help you tackle different database
deployment situations. Good luck!

## Further Reading

If you want to read more about the database configuration, here are some helpful links:

- [Manual Knex Rollback](./manual-knex-rollback.md)
- [Read more about Knex](http://knexjs.org/), the database wrapper that we use.
- [Install `pgAdmin` 4](https://www.pgadmin.org/), a helpful tool for querying your database.
