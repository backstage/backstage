# @backstage/integration-aws-node

## 0.2.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.13-next.0
  - @backstage/connections@0.5.1-next.0
  - @backstage/errors@1.4.2-next.0

## 0.2.5

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/connections@0.5.0
  - @backstage/config@1.3.12
  - @backstage/errors@1.4.1

## 0.2.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/connections@0.5.0-next.0

## 0.2.4

### Patch Changes

- f81ca4e: Credential providers returned by `DefaultAwsCredentialsManager` now include a `roleArn` field with the ARN of the IAM role the credentials are for, when the account is configured to assume a role.
- Updated dependencies
  - @backstage/errors@1.4.0
  - @backstage/config@1.3.11
  - @backstage/connections@0.4.2

## 0.2.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/config@1.3.11-next.0
  - @backstage/connections@0.4.2-next.0

## 0.2.4-next.0

### Patch Changes

- f81ca4e: Credential providers returned by `DefaultAwsCredentialsManager` now include a `roleArn` field with the ARN of the IAM role the credentials are for, when the account is configured to assume a role.

## 0.2.3

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.10
  - @backstage/errors@1.3.2
  - @backstage/connections@0.4.1

## 0.2.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.10-next.0
  - @backstage/errors@1.3.2-next.0
  - @backstage/connections@0.4.1-next.0

## 0.2.2

### Patch Changes

- Updated dependencies
  - @backstage/connections@0.4.0
  - @backstage/config@1.3.9

## 0.2.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.9-next.0
  - @backstage/connections@0.4.0-next.0

## 0.2.1

### Patch Changes

- 4ce59cc: Added an alpha `createAwsCredentialsManagerFromConnection` export that creates an `AwsCredentialsManager` backed by the connections system, allowing AWS credential resolution through the new `aws` connection type. The existing configuration-based setup is unchanged.
- Updated dependencies
  - @backstage/connections@0.3.0

## 0.2.0

### Minor Changes

- 8df06ec: Added `webIdentityTokenFile` to `AwsIntegrationAccountConfig` and
  `AwsIntegrationDefaultAccountConfig`. When set along with a `roleName`,
  `DefaultAwsCredentialsManager` retrieves credentials by calling
  `AssumeRoleWithWebIdentity` (via `fromTokenFile`) using the file's
  contents as the web identity token. The file is re-read on each
  credential refresh.

  The validator rejects combining `webIdentityTokenFile` with
  `accessKeyId`/`secretAccessKey`, `profile`, or `externalId`, and
  rejects setting it without a `roleName`.

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/config@1.3.8

## 0.2.0-next.1

### Minor Changes

- 8df06ec: Added `webIdentityTokenFile` to `AwsIntegrationAccountConfig` and
  `AwsIntegrationDefaultAccountConfig`. When set along with a `roleName`,
  `DefaultAwsCredentialsManager` retrieves credentials by calling
  `AssumeRoleWithWebIdentity` (via `fromTokenFile`) using the file's
  contents as the web identity token. The file is re-read on each
  credential refresh.

  The validator rejects combining `webIdentityTokenFile` with
  `accessKeyId`/`secretAccessKey`, `profile`, or `externalId`, and
  rejects setting it without a `roleName`.

## 0.1.22-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/config@1.3.8-next.0

## 0.1.21

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/config@1.3.7

## 0.1.21-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/config@1.3.7-next.0

## 0.1.20

### Patch Changes

- 7455dae: Use node prefix on native imports

## 0.1.20-next.0

### Patch Changes

- 7455dae: Use node prefix on native imports
- Updated dependencies
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7

## 0.1.19

### Patch Changes

- 05f60e1: Refactored constructor parameter properties to explicit property declarations for compatibility with TypeScript's `erasableSyntaxOnly` setting. This internal refactoring maintains all existing functionality while ensuring TypeScript compilation compatibility.
- Updated dependencies
  - @backstage/config@1.3.6

## 0.1.19-next.0

### Patch Changes

- 05f60e1: Refactored constructor parameter properties to explicit property declarations for compatibility with TypeScript's `erasableSyntaxOnly` setting. This internal refactoring maintains all existing functionality while ensuring TypeScript compilation compatibility.
- Updated dependencies
  - @backstage/config@1.3.6-next.0
  - @backstage/errors@1.2.7

## 0.1.18

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.5

## 0.1.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.4-next.0

## 0.1.17

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.3

## 0.1.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.3-next.0

## 0.1.16

### Patch Changes

- db4630e: Fixed bug in DefaultAwsCredentialsManager where aws.mainAccount.region has no effect on the STS region used for account ID lookup during credential provider lookup when falling back to the main account, and it does not default to us-east-1
- Updated dependencies
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7

## 0.1.16-next.0

### Patch Changes

- db4630e: Fixed bug in DefaultAwsCredentialsManager where aws.mainAccount.region has no effect on the STS region used for account ID lookup during credential provider lookup when falling back to the main account, and it does not default to us-east-1
- Updated dependencies
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7

## 0.1.15

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7

## 0.1.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.2-next.0
  - @backstage/errors@1.2.7-next.0

## 0.1.14

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.6
  - @backstage/config@1.3.1

## 0.1.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.6-next.0
  - @backstage/config@1.3.1-next.0

## 0.1.13

### Patch Changes

- 52ae92d: The `getDefaultCredentialsChain` function now accepts and applies a `region` parameter, preventing it from defaulting to `us-east-1` when no region is specified.
- Updated dependencies
  - @backstage/config@1.3.0
  - @backstage/errors@1.2.5

## 0.1.13-next.0

### Patch Changes

- 52ae92d: The `getDefaultCredentialsChain` function now accepts and applies a `region` parameter, preventing it from defaulting to `us-east-1` when no region is specified.
- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4

## 0.1.12

### Patch Changes

- 81a995f: Updated dependency `aws-sdk-client-mock` to `^4.0.0`.
- 823cf8e: Updated dependency `aws-sdk-client-mock-jest` to `^4.0.0`.
- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4

## 0.1.11

### Patch Changes

- 81a995f: Updated dependency `aws-sdk-client-mock` to `^4.0.0`.
- 823cf8e: Updated dependency `aws-sdk-client-mock-jest` to `^4.0.0`.
- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4

## 0.1.10

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4

## 0.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0-next.1
  - @backstage/errors@1.2.4-next.0

## 0.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.4-next.0
  - @backstage/config@1.1.2-next.0

## 0.1.9

### Patch Changes

- 6d898f7: All single-line secrets read from config will now have both leading and trailing whitespace trimmed. This is done to ensure that the secrets are always valid HTTP header values, since many fetch implementations will include the header value itself when an error is thrown due to invalid header values.
- Updated dependencies
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3

## 0.1.9-next.0

### Patch Changes

- 6d898f7: All single-line secrets read from config will now have both leading and trailing whitespace trimmed. This is done to ensure that the secrets are always valid HTTP header values, since many fetch implementations will include the header value itself when an error is thrown due to invalid header values.
- Updated dependencies
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3

## 0.1.8

### Patch Changes

- 20d97d28a3: Updated dependency `aws-sdk-client-mock-jest` to `^3.0.0`.
- 3d043526f4: Updated dependency `aws-sdk-client-mock` to `^3.0.0`.
- Updated dependencies
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3

## 0.1.7

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.3
  - @backstage/config@1.1.1

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.3-next.0
  - @backstage/config@1.1.1-next.0

## 0.1.6

### Patch Changes

- Updated dependencies
  - @backstage/config@1.1.0
  - @backstage/errors@1.2.2

## 0.1.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/config@1.1.0-next.2
  - @backstage/errors@1.2.2-next.0

## 0.1.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.1.0-next.1
  - @backstage/errors@1.2.1

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.1.0-next.0
  - @backstage/errors@1.2.1

## 0.1.5

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.1
  - @backstage/config@1.0.8

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.1-next.0
  - @backstage/config@1.0.8

## 0.1.4

### Patch Changes

- 5f2c38c70f5b: Fix SNYK-JS-FASTXMLPARSER-5668858 (`fast-xml-parser`) by upgrading aws-sdk to at least the current latest version.
- Updated dependencies
  - @backstage/errors@1.2.0
  - @backstage/config@1.0.8

## 0.1.4-next.1

### Patch Changes

- 5f2c38c70f5b: Fix SNYK-JS-FASTXMLPARSER-5668858 (`fast-xml-parser`) by upgrading aws-sdk to at least the current latest version.
- Updated dependencies
  - @backstage/config@1.0.7
  - @backstage/errors@1.2.0-next.0

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.0-next.0
  - @backstage/config@1.0.7

## 0.1.3

### Patch Changes

- 3659c71c5d9: Standardize `@aws-sdk` v3 versions
- Updated dependencies
  - @backstage/config@1.0.7
  - @backstage/errors@1.1.5

## 0.1.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.1.5
  - @backstage/config@1.0.7

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.1.5-next.0
  - @backstage/config@1.0.7-next.0

## 0.1.1

### Patch Changes

- 89062b8ba0: Skip STS API calls where not needed, to support Minio use cases
- Updated dependencies
  - @backstage/config@1.0.6
  - @backstage/errors@1.1.4

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.0.6-next.0
  - @backstage/errors@1.1.4

## 0.1.0

### Minor Changes

- 13278732f6: New package for AWS integration node library

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.1.4
  - @backstage/config@1.0.5

## 0.1.0-next.0

### Minor Changes

- 13278732f6: New package for AWS integration node library

### Patch Changes

- Updated dependencies
  - @backstage/config@1.0.5-next.1
  - @backstage/errors@1.1.4-next.1
