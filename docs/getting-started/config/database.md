---
id: database
title: Database
description: How to set up PostgreSQL for your Backstage instance.
---

Audience: Admins

## Summary

This guide walks through how to set up a PostgreSQL database to host your Backstage data. It assumes you've already have a scaffolded Backstage app from following the [Creating your Backstage App](../index.md) guide.

By the end of this tutorial, you will have a working PostgreSQL database hooked up to your Backstage install.

## Temporary PostgreSQL for local development

To use PostgreSQL while developing an app, install the embedded server at the
workspace root. The CLI starts it when you run `yarn start`.

```sh
yarn add --dev --exact embedded-postgres@18.3.0-beta.17
```

Set the database client in `app-config.local.yaml`:

```yaml
backend:
  database:
    client: embedded-postgres
```

The CLI chooses a local port and generates a password for the session. To
connect with tools such as `psql`, set `backend.database.connection.port`,
`user`, and `password` in your local config. The server listens on localhost
by default. Set `backend.database.connection.host` to choose another local
address to listen on. Under `backend.database.connection.flags`, use the
`postgres` and `initdb` arrays for additional server and initialization arguments.

Backend reloads reuse the database. Starting a new CLI session creates an empty
database. For data you want to keep, or when running a built backend in
production, configure the `pg` client with an independently operated PostgreSQL
server as described below.

Run the CLI as a non-root user. The installed package needs a native binary for
your operating system and CPU, its required system libraries, and permission to
execute it. Enable optional dependencies and the native package's `postinstall`
script when installing. If your environment cannot run the binary, configure
`pg` with an external server. For plugin tests, see
[Testing database interactions](../../backend-system/building-plugins-and-modules/02-testing.md#testing-database-interactions)
for database selection and running tests as root.

## Prerequisites

This guide assumes a basic understanding of working on a Linux based operating system and have some experience with the terminal, specifically, these commands: `apt-get`, `psql`, `yarn`.

- Access to a Linux-based operating system, such as Linux, MacOS or
  [Windows Subsystem for Linux](https://docs.microsoft.com/en-us/windows/wsl/)
- An account with elevated rights to install prerequisites on your operating
  system
- If the database is not hosted on the same server as the Backstage app, the
  PostgreSQL port needs to be accessible (the default is `5432` or `5433`)

## 1. Install and Configure PostgreSQL

:::tip[Already configured your database?]

If you've already installed PostgreSQL and created a schema and user, you can skip to [Step 2](#2-configuring-backstage-pg-client).

:::

Let's install PostgreSQL and get it set up for our Backstage app. First, we'll need to actually install the SQL server.

:::caution

The command below is for Linux. If you're not on Linux or having issues with package managers, check out [how to install PostgreSQL](https://www.postgresql.org/download/) to help you get sorted.

:::

```shell
sudo apt-get install postgresql
```

To test if your database is working:

```shell
sudo -u postgres psql
```

You should see a very welcoming message, like:

```shell
psql (12.9 (Ubuntu 12.9-0ubuntu0.20.04.1))
Type "help" for help.

postgres=#
```

For this tutorial we're going to use the existing postgres user. The next step is to set the password for this user. You'll want to replace the `<secret>` with a real password in the command below. Keep note of the password you choose here, you'll need it later.

```shell
postgres=# ALTER USER postgres PASSWORD '<secret>';
```

That's enough database administration to get started. Type `\q`, followed by
pressing the enter key. Then again type `exit` and press enter. Next, you need
to install and configure the client.

## 2. Configuring Backstage `pg` Client

Use your favorite editor to open `app-config.yaml` and add your PostgreSQL configuration in the root directory of your Backstage app using the credentials from the previous steps.

```yaml title="app-config.yaml"
backend:
  database:
    # highlight-remove-start
    client: better-sqlite3
    connection: ':memory:'
    # highlight-remove-end
    # highlight-add-start
    # config options: https://node-postgres.com/apis/client
    client: pg
    connection:
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      password: ${POSTGRES_PASSWORD}
    # highlight-add-end
```

The `${...}` syntax denotes environment variables, specifically,

1. `POSTGRES_HOST` - The URL/IP to access your PostgreSQL database at. If you've installed PostgreSQL locally, this will likely be 127.0.0.1.
2. `POSTGRES_PORT` - The port to access your PostgreSQL database on. If you've installed PostgreSQL locally, this will be `5432` or `5433`.
3. `POSTGRES_USER` - The user from the SQL command above, `postgres`.
4. `POSTGRES_PASSWORD` - The password you set in the SQL command above.

When filling these out, you have 2 choices,

1. Use environment variables when you launch Backstage, either using an environment variable injector like [`dotenv-cli`](https://www.npmjs.com/package/dotenv-cli) or [`env-cmd`](https://www.npmjs.com/package/env-cmd) or loading the variables directly with `EXPORT POSTGRES_...=...`.
2. Replacing the entire `${POSTGRES_...}` string with the value you identified earlier. This is the less secure option, but worth doing if you don't have much experience with environment variables.

:::danger

If you opt for the second option of replacing the entire string, take care to not commit your `app-config.yaml` to source control. It may contain passwords that you don't want leaked.

:::

## Passwordless PostgreSQL in the Cloud

If you want to host your PostgreSQL server in the cloud with passwordless authentication, you can use Azure Database for PostgreSQL with Microsoft Entra authentication, Google Cloud SQL for PostgreSQL with Cloud IAM, or Amazon RDS for PostgreSQL with AWS IAM authentication.

### Azure with Entra authentication

Remove `password` from the connection configuration and set `type` to `azure`.

Optionally set `tokenCredential` with the following properties. If no credential information is provided, it will default to using Default Azure Credential and a tokenRenewalOffsetTime of 5 minutes.

#### Credential Selection

The credential type is automatically inferred based on the fields you provide:

- Client Secret Credential is used when all three are provided:
  - `tenantId`
  - `clientId`
  - `clientSecret`
- Managed Identity Credential is used when only `clientId` is provided. This enables user-assigned managed identity.
- Default Azure Credential is used when no credential fields are provided. Default Azure Credential supports [many credential types](https://learn.microsoft.com/azure/developer/javascript/sdk/authentication/credential-chains#use-defaultazurecredential-for-flexibility), choosing one based on the runtime environment.

#### Token Renewal

Set `tokenRenewalOffsetTime` to control how early OAuth tokens should be refreshed.

The value may be:

- A human-readable string such as '1d', '2 hours', '30 seconds'
- A duration object, e.g. { minutes: 3, seconds: 30 }

Azure PostgreSQL uses short-lived Entra ID access tokens.
By default, the database connector refreshes tokens 5 minutes before they expire.

#### User Configuration

Set `user` to the display name of your Entra ID group, service principal, or managed identity. Set it to the user principal name if you're authenticating with a user's credentials.

#### Example

```yaml title="app-config.yaml"
backend:
  database:
    client: pg
    connection:
      # highlight-add-start
      type: azure
      tokenCredential:
        tokenRenewalOffsetTime: 5 minutes
      # highlight-add-end
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      # highlight-remove-start
      password: ${POSTGRES_PASSWORD}
      # highlight-remove-end
```

### Google with Cloud IAM

Remove `password` from the connection configuration and set `type` to `cloudsql`.

Under the hood, this implements [Automatic IAM Database Authentication](https://github.com/GoogleCloudPlatform/cloud-sql-nodejs-connector?tab=readme-ov-file#automatic-iam-database-authentication).

For an IAM user account, set `user` to the user's email address. For a service account, set `user` to the service account's email without the .gserviceaccount.com domain suffix.

```yaml title="app-config.yaml"
backend:
  database:
    client: pg
    connection:
      # highlight-add-start
      type: cloudsql
      instance: my-project:region:my-instance
      # highlight-add-end
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      # highlight-remove-start
      password: ${POSTGRES_PASSWORD}
      # highlight-remove-end
```

### AWS with RDS IAM authentication

Remove `password` from the connection configuration and set `type` to `rds`. The connector generates short-lived IAM authentication tokens (via the [`@aws-sdk/rds-signer`](https://www.npmjs.com/package/@aws-sdk/rds-signer) package) instead of using a static password. It renews cached authentication settings for new connections one minute before either the token's 15-minute lifetime or the signing credentials expire.

#### Prerequisites

This assumes your RDS instance and IAM are already set up for IAM database authentication. See the AWS documentation for that infrastructure:

- [Enable IAM database authentication](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.Enabling.html)
- [Create a database account that uses IAM authentication](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.DBAccounts.html) (the DB user needs the `rds_iam` role)
- [Grant `rds-db:connect` to the IAM identity](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.IAMPolicy.html) the backend runs as (e.g. an EKS IRSA role, EC2 instance role, or local profile)
- The [Amazon RDS certificate bundle](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html#UsingWithRDS.SSL.CertificatesAllRegions) (IAM authentication requires SSL/TLS), available to the backend, see [Configuration](#configuration) below

#### Configuration

Set `user` to the database user that has the `rds_iam` role, and `region` to the AWS region of the instance. IAM authentication also [requires an SSL/TLS connection](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.html).

To verify the server identity, set `ssl.ca` to the Amazon RDS certificate bundle for your setup, either the global bundle or the [bundle for your region](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html#UsingWithRDS.SSL.CertificatesAllRegions). You can either paste the certificate contents inline, or bake the `.pem` into your container image and reference it with `$file` (recommended, as the bundle is large). If you only need encryption without server verification (less secure), set `ssl: { rejectUnauthorized: false }` instead.

```yaml title="app-config.yaml"
backend:
  database:
    client: pg
    connection:
      # highlight-add-start
      type: rds
      region: us-east-1
      ssl:
        # path to the RDS certificate bundle baked into your container image
        ca:
          $file: /path/to/rds-bundle.pem
      # highlight-add-end
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      # highlight-remove-start
      password: ${POSTGRES_PASSWORD}
      # highlight-remove-end
```

[Start the Backstage app](../index.md#creating-and-running-a-backstage-application):

```shell
yarn start
```

After the Backstage frontend launches, you should notice that nothing has changed. This is a good sign. If everything is setup correctly above, this means that the data is flowing from the demo data files directly into your database!

We've now made your data persist in your Backstage database.

## Alternatives

You may not want to install Postgres locally, the following sections outline alternatives.

### Docker

You can run Postgres in a Docker container, this is great for local development or getting a Backstage POC up and running quickly, here's how:

First we need to pull down the container image, we'll use Postgres 18, check out the [Postgres Version Policy](../../overview/versioning-policy.md#postgresql-releases) to learn which versions are supported.

```shell
docker pull postgres:18-trixie
```

Then we just need to start up the container.

```shell
docker run -d --name postgres --restart=always -p 5432:5432 -e POSTGRES_PASSWORD=<secret> postgres:18-trixie
```

This will run Postgres in the background for you, but remember to start it up again when you reboot your system.

### Docker Compose

Another way to run Postgres is to use Docker Compose, here's what that would look like:

```yaml title="docker-compose.local.yaml"
services:
  postgres:
    image: postgres:18-trixie
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: <secret>
      # If you want to set a timezone you can use the following environment variables, this is handy when trying to figure out when scheduled tasks will run!
      # TZ: Europe/Stockholm
      # PGTZ: Europe/Stockholm
    ports:
      - 5432:5432
```

Then you would just run `docker compose -f docker-compose.local.yaml up` to start Postgres.

## Next Steps

We recommend you read [Setting up authentication](./authentication.md) next.

## Further Reading

If you want to read more about the database configuration, here are some helpful links:

- [Configuring Plugin Databases](../../tutorials/configuring-plugin-databases.md#privileges)
- [Manual Knex Rollback](../../tutorials/manual-knex-rollback.md)
- [Read more about Knex](http://knexjs.org/), the database wrapper that we use.
- [Install `pgAdmin` 4](https://www.pgadmin.org/), a helpful tool for querying your database.
