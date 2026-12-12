> For the complete documentation index, see [llms.txt](/llms.txt)

# Built-in connection types

> Directory of the built-in Backstage connection types

The `@backstage/connections` package provides the canonical
[connection types](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#connection-type) in this directory. Each type
has its own guide with valid configuration, connection fields,
[authentication methods](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#authentication-method), lookup behavior,
selection rules, and a typed consumption example.

## Cloud accounts and storage

- [AWS](https://backstage.io/docs/backend-system/core-services/connections/types/aws-connection.md) resolves account credentials by AWS account number or
  Amazon Resource Name (ARN). It supports the `account` authentication method.
- [AWS S3](https://backstage.io/docs/backend-system/core-services/connections/types/aws-s3.md) represents Amazon Simple Storage Service (S3) and
  S3-compatible endpoints. It supports `none`, `accessKey`, and `assumeRole`.
- [Azure Blob Storage](https://backstage.io/docs/backend-system/core-services/connections/types/azure-blob-storage.md) supports account keys,
  shared access signature (SAS) tokens, connection strings, Microsoft Entra ID
  credentials, and unauthenticated access.
- [Google Cloud Storage](https://backstage.io/docs/backend-system/core-services/connections/types/google-gcs.md) supports service-account and
  unauthenticated access.

## Source control

- [AWS CodeCommit](https://backstage.io/docs/backend-system/core-services/connections/types/aws-codecommit.md) supports access keys and role
  assumption.
- [Azure DevOps](https://backstage.io/docs/backend-system/core-services/connections/types/azure.md) supports personal access tokens (PATs),
  client credentials, managed identities, and unauthenticated access.
- [Bitbucket Cloud](https://backstage.io/docs/backend-system/core-services/connections/types/bitbucket-cloud.md) supports tokens, app passwords,
  OAuth client credentials, and unauthenticated access.
- [Bitbucket Server](https://backstage.io/docs/backend-system/core-services/connections/types/bitbucket-server.md) supports tokens, basic
  authentication, and unauthenticated access.
- [Gerrit](https://backstage.io/docs/backend-system/core-services/connections/types/gerrit.md) supports basic authentication and
  unauthenticated access.
- [Gitea](https://backstage.io/docs/backend-system/core-services/connections/types/gitea.md) supports basic authentication and unauthenticated
  access.
- [GitHub](https://backstage.io/docs/backend-system/core-services/connections/types/github.md) supports tokens, GitHub Apps, and
  unauthenticated access, including app selection by organization.
- [GitLab](https://backstage.io/docs/backend-system/core-services/connections/types/gitlab.md) supports tokens and unauthenticated access.

## Developer platforms

- [Argo CD](https://backstage.io/docs/next/backend-system/core-services/connections/types/argocd.md) supports API token authentication.
- [Datadog](https://backstage.io/docs/next/backend-system/core-services/connections/types/datadog.md) supports paired API and application keys.
- [Grafana](https://backstage.io/docs/next/backend-system/core-services/connections/types/grafana.md) supports service-account tokens for Grafana Cloud
  and self-hosted instances, and basic authentication for self-hosted instances.
- [Harness](https://backstage.io/docs/backend-system/core-services/connections/types/harness.md) supports token authentication with an optional
  additional API key.
- [Jenkins](https://backstage.io/docs/next/backend-system/core-services/connections/types/jenkins.md) supports API tokens and unauthenticated access.
- [Jira](https://backstage.io/docs/next/backend-system/core-services/connections/types/jira.md) supports Cloud API tokens, Data Center personal access
  tokens and unauthenticated access.
- [PagerDuty](https://backstage.io/docs/next/backend-system/core-services/connections/types/pagerduty.md) supports account-specific REST API tokens
  with an explicit regional API destination.
- [Snyk](https://backstage.io/docs/next/backend-system/core-services/connections/types/snyk.md) supports API tokens for regional API endpoints.
- [SonarQube](https://backstage.io/docs/next/backend-system/core-services/connections/types/sonarqube.md) supports Bearer tokens, explicit Basic token
  compatibility and unauthenticated access.

## Common behavior

Every [configured connection](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#configured-connection) supports the
framework-owned `type`, `title`, `match`, and `auth` fields. Every
[authentication entry](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#authentication-entry) supports `method`,
`title`, and `match` in addition to the fields defined by its method.

Most built-in types have [multiton cardinality](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#cardinality) and
use the `host` [lookup strategy](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-strategies). Their
consumers pass `query: { url }`, and the service selects the connection whose
`baseUrl` host matches the parsed query URL host.

AWS is the exception. It is a singleton that accepts `accountId` or `arn` in
its [lookup query](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#lookup-queries) and selects an account
authentication entry from within the connection.

Unless a type documents its own authentication selection rules, the service
returns the first authentication entry visible to the calling plugin. See
[What happens during `find`](https://backstage.io/docs/backend-system/core-services/connections/concepts.md#what-happens-during-find) for the
complete selection order.

## Inspect schemas programmatically

The `connectionTypes` registry exposes portable schemas without exposing Zod
objects. Generic tooling can inspect the JSON Schema for a connection type and
each authentication method:

```ts
import { connectionTypes } from '@backstage/connections';

const github = connectionTypes.github;

const connectionSchema = github.configSchema.schema().schema;
const authSchemas = github.authMethods.map(authMethod => ({
  method: authMethod.method,
  title: authMethod.title,
  schema: authMethod.configSchema.schema().schema,
}));
```

`configSchema` covers type-specific connection fields. Framework-owned fields
are added by the configuration pipeline and are not part of that schema.
