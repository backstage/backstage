> For the complete documentation index, see [llms.txt](/llms.txt)

# Core Backend Service APIs

> Core backend service APIs

The default backend provides several [core services](https://github.com/backstage/backstage/blob/master/packages/backend-plugin-api/src/services/definitions/coreServices.ts) out of the box which includes access to configuration, logging, URL Readers, databases and more.

All core services are available through the `coreServices` namespace in the `@backstage/backend-plugin-api` package:

```ts
import { coreServices } from '@backstage/backend-plugin-api';
```

## Service Documentation Index

- [Auth Service](https://backstage.io/docs/backend-system/core-services/auth.md) - Token authentication and credentials management.
- [Cache Service](https://backstage.io/docs/backend-system/core-services/cache.md) - Key-value store for caching data.
- [Database Service](https://backstage.io/docs/backend-system/core-services/database.md) - Database access and management via [knex](https://knexjs.org/).
- [Discovery Service](https://backstage.io/docs/backend-system/core-services/discovery.md) - Service discovery for inter-plugin communication.
- [Http Auth Service](https://backstage.io/docs/backend-system/core-services/http-auth.md) - Authentication of HTTP requests.
- [Http Router Service](https://backstage.io/docs/backend-system/core-services/http-router.md) - HTTP route registration for plugins.
- [Identity Service](https://backstage.io/docs/backend-system/core-services/identity.md) - Deprecated user authentication service, use the [Auth Service](https://backstage.io/docs/backend-system/core-services/auth.md) instead.
- [Lifecycle Service](https://backstage.io/docs/backend-system/core-services/lifecycle.md) - Registration of plugin startup and shutdown lifecycle hooks.
- [Logger Service](https://backstage.io/docs/backend-system/core-services/logger.md) - Plugin-level logging.
- [Metrics Service](https://backstage.io/docs/backend-system/core-services/metrics.md) - Plugin-scoped metrics instrumentation (alpha).
- [Permissions Service](https://backstage.io/docs/backend-system/core-services/permissions.md) - Permission system integration for authorization of user actions.
- [Plugin Metadata Service](https://backstage.io/docs/backend-system/core-services/plugin-metadata.md) - Built-in service for accessing metadata about the current plugin.
- [Root Config Service](https://backstage.io/docs/backend-system/core-services/root-config.md) - Access to static configuration.
- [Root Health Service](https://backstage.io/docs/backend-system/core-services/root-health.md) - Health check endpoints for the backend.
- [Root Http Router Service](https://backstage.io/docs/backend-system/core-services/root-http-router.md) - HTTP route registration for root services.
- [Root Lifecycle Service](https://backstage.io/docs/backend-system/core-services/root-lifecycle.md) - Registration of backend startup and shutdown lifecycle hooks.
- [Root Logger Service](https://backstage.io/docs/backend-system/core-services/root-logger.md) - Root-level logging.
- [Scheduler Service](https://backstage.io/docs/backend-system/core-services/scheduler.md) - Scheduling of distributed background tasks.
- [Token Manager Service](https://backstage.io/docs/backend-system/core-services/token-manager.md) - Deprecated service authentication service, use the [Auth Service](https://backstage.io/docs/backend-system/core-services/auth.md) instead.
- [Tracing Service](https://backstage.io/docs/backend-system/core-services/tracing.md) - Plugin-scoped trace span emission with built-in principal enrichment (alpha).
- [Url Reader Service](https://backstage.io/docs/backend-system/core-services/url-reader.md) - Reading content from external systems.
- [User Info Service](https://backstage.io/docs/backend-system/core-services/user-info.md) - Authenticated user information retrieval.
