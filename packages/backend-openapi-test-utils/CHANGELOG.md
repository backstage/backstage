# @backstage/backend-openapi-test-utils

## 0.0.1

### Patch Changes

- 2f5ae92: Added a new package that provides `wrapServer`, which validates the requests and responses of your backend router tests against its OpenAPI spec. It was previously available as `@backstage/backend-openapi-utils/testUtils`, and is now a separate package so that its test-only dependencies are not installed in production.
- Updated dependencies
  - @backstage/types@1.2.3
