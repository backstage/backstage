/*
 * Copyright 2020 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { FilterPredicate } from '@backstage/filter-predicates';
import { HumanDuration, JsonObject } from '@backstage/types';

export interface Config {
  app: {
    baseUrl: string; // defined in core, but repeated here without doc
  };

  backend?: {
    /**
     * The full base URL of the backend, as seen from the browser's point of
     * view as it makes calls to the backend.
     */
    baseUrl: string;

    lifecycle?: {
      /**
       * The maximum time that paused requests will wait for the service to start, before returning an error.
       * Defaults to 5 seconds
       * Supported formats:
       * - A string in the format of '1d', '2 seconds' etc. as supported by the `ms`
       *   library.
       * - A standard ISO formatted duration string, e.g. 'P2DT6H' or 'PT1M'.
       * - An object with individual units (in plural) as keys, e.g. `{ days: 2, hours: 6 }`.
       */
      startupRequestPauseTimeout?: string | HumanDuration;
      /**
       * The minimum time that the HTTP server will delay the shutdown of the backend. During this delay health checks will be set to failing, allowing traffic to drain.
       * Defaults to 0 seconds.
       * Supported formats:
       * - A string in the format of '1d', '2 seconds' etc. as supported by the `ms`
       *   library.
       * - A standard ISO formatted duration string, e.g. 'P2DT6H' or 'PT1M'.
       * - An object with individual units (in plural) as keys, e.g. `{ days: 2, hours: 6 }`.
       */
      serverShutdownDelay?: string | HumanDuration;
    };

    /**
     * Corresponds to the Express `trust proxy` setting.
     *
     * @see https://expressjs.com/en/guide/behind-proxies.html
     * @remarks
     *
     * This setting is used to determine whether the backend should trust the
     * `X-Forwarded-*` headers that are set by proxies. This is important for
     * determining the original client IP address and protocol (HTTP/HTTPS) when
     * the backend is behind a reverse proxy or load balancer.
     */
    trustProxy?: boolean | number | string | string[];

    /** Address that the backend should listen to. */
    listen?:
      | string
      | {
          /** Address of the interface that the backend should bind to. */
          host?: string;
          /** Port that the backend should listen to. */
          port?: string | number;
        };

    /**
     * HTTPS configuration for the backend. If omitted the backend will serve HTTP.
     *
     * Setting this to `true` will cause self-signed certificates to be generated, which
     * can be useful for local development or other non-production scenarios.
     */
    https?:
      | true
      | {
          /** Certificate configuration */
          certificate?: {
            /** PEM encoded certificate. Use $file to load in a file */
            cert: string;
            /**
             * PEM encoded certificate key. Use $file to load in a file.
             * @visibility secret
             */
            key: string;
          };
        };

    /**
     * Server-level HTTP options configuration for the backend.
     * These options are passed directly to the underlying Node.js HTTP server.
     *
     * Timeout values support multiple formats:
     * - A number in milliseconds
     * - A string in the format of '1d', '2 seconds' etc. as supported by the `ms` library
     * - A standard ISO formatted duration string, e.g. 'P2DT6H' or 'PT1M'
     * - An object with individual units (in plural) as keys, e.g. `{ days: 2, hours: 6 }`
     */
    server?: {
      /** Sets the timeout value for receiving the complete HTTP headers from the client. */
      headersTimeout?: number | string | HumanDuration;
      /** Sets the timeout value for receiving the entire request (headers and body) from the client. */
      requestTimeout?: number | string | HumanDuration;
      /** Sets the timeout value for inactivity on a socket during keep-alive. */
      keepAliveTimeout?: number | string | HumanDuration;
      /** Sets the timeout value for sockets. */
      timeout?: number | string | HumanDuration;
      /** Limits maximum incoming headers count. */
      maxHeadersCount?: number;
      /** Sets the maximum number of requests socket can handle before closing keep alive connection. */
      maxRequestsPerSocket?: number;
    };

    /**
     * Options used by the default auditor service.
     */
    auditor?: {
      /**
       * Defines how audit event severity levels are mapped to log levels.
       * This allows you to control the verbosity of audit logs based on the
       * severity of the event. For example, you might want to log 'low' severity
       * events as 'debug' messages, while logging 'critical' events as 'error'
       * messages. Each severity level ('low', 'medium', 'high', 'critical')
       * can be mapped to one of the standard log levels ('debug', 'info', 'warn', 'error').
       *
       * By default, audit events are mapped to log levels as follows:
       * - `low`: `debug`
       * - `medium`: `info`
       * - `high`: `info`
       * - `critical`: `info`
       */
      severityLogLevelMappings?: {
        low?: 'debug' | 'info' | 'warn' | 'error';
        medium?: 'debug' | 'info' | 'warn' | 'error';
        high?: 'debug' | 'info' | 'warn' | 'error';
        critical?: 'debug' | 'info' | 'warn' | 'error';
      };
    };

    /**
     * Options used by the default actions service.
     */
    actions?: {
      /**
       * List of plugin sources to load actions from.
       */
      pluginSources?: string[];

      /**
       * Filter configuration for actions. Allows controlling which actions
       * are exposed to consumers based on patterns and attributes.
       */
      filter?: {
        /**
         * Rules for actions to include. An action must match at least one rule to be included.
         * Each rule can specify an id pattern and/or attribute constraints.
         * If no include rules are specified, all actions are included by default.
         *
         * @example
         * ```yaml
         * include:
         *   - id: 'catalog:*'
         *     attributes:
         *       destructive: false
         *   - id: 'scaffolder:*'
         * ```
         */
        include?: Array<{
          /**
           * Glob pattern for action IDs to match.
           * Action IDs have the format `{pluginId}:{actionName}`.
           * @example 'catalog:*'
           */
          id?: string;

          /**
           * Attribute constraints. All specified attributes must match.
           * Actions are compared against their resolved attributes (with defaults applied).
           */
          attributes?: {
            /**
             * If specified, only match actions where destructive matches this value.
             * Actions default to destructive: false when readOnly is true,
             * and destructive: true otherwise.
             */
            destructive?: boolean;

            /**
             * If specified, only match actions where readOnly matches this value.
             * Actions default to readOnly: false if not explicitly set.
             */
            readOnly?: boolean;

            /**
             * If specified, only match actions where idempotent matches this value.
             * Actions default to idempotent: false if not explicitly set.
             */
            idempotent?: boolean;
          };
        }>;

        /**
         * Rules for actions to exclude. Exclusions take precedence over inclusions.
         * Each rule can specify an id pattern and/or attribute constraints.
         *
         * @example
         * ```yaml
         * exclude:
         *   - id: '*:delete-*'
         *   - attributes:
         *       readOnly: false
         * ```
         */
        exclude?: Array<{
          /**
           * Glob pattern for action IDs to match.
           * Action IDs have the format `{pluginId}:{actionName}`.
           * @example '*:delete-*'
           */
          id?: string;

          /**
           * Attribute constraints. All specified attributes must match.
           * Actions are compared against their resolved attributes (with defaults applied).
           */
          attributes?: {
            /**
             * If specified, only match actions where destructive matches this value.
             * Actions default to destructive: false when readOnly is true,
             * and destructive: true otherwise.
             */
            destructive?: boolean;

            /**
             * If specified, only match actions where readOnly matches this value.
             * Actions default to readOnly: false if not explicitly set.
             */
            readOnly?: boolean;

            /**
             * If specified, only match actions where idempotent matches this value.
             * Actions default to idempotent: false if not explicitly set.
             */
            idempotent?: boolean;
          };
        }>;
      };
    };

    /**
     * Options used by the default auth, httpAuth and userInfo services.
     */
    auth?: {
      /**
       * Keys shared by all backends for signing and validating backend tokens.
       * @deprecated this will be removed when the backwards compatibility is no longer needed with backend-common
       */
      keys?: {
        /**
         * Secret for generating tokens. Should be a base64 string, recommended
         * length is 24 bytes.
         *
         * @visibility secret
         */
        secret: string;
      }[];
      /**
       * This disables the otherwise default auth policy, which requires all
       * requests to be authenticated with either user or service credentials.
       *
       * Disabling this check means that the backend will no longer block
       * unauthenticated requests, but instead allow them to pass through to
       * plugins.
       *
       * If permissions are enabled, unauthenticated requests will be treated
       * exactly as such, leaving it to the permission policy to determine what
       * permissions should be allowed for an unauthenticated identity. Note
       * that this will also apply to service-to-service calls between plugins
       * unless you configure credentials for service calls.
       */
      dangerouslyDisableDefaultAuthPolicy?: boolean;

      /**
       * Require the issuer of user and plugin tokens to exactly match the
       * external base URL of the plugin that issued them, as returned by the
       * discovery service. User tokens must be issued by the `auth` plugin,
       * and plugin tokens by the plugin that is the subject of the token.
       * Defaults to `false`.
       *
       * Only enable this when the discovery service returns a single,
       * stable external base URL for each plugin, and when the auth backend
       * has `auth.experimentalUserIdentityProofIssuer` enabled, since
       * limited user tokens without an issuer are rejected.
       */
      strictIssuerValidation?: boolean;

      /**
       * JWS "alg" (Algorithm) Header Parameter value used when minting
       * plugin-to-plugin tokens with the database key store. Defaults to
       * ES256. Set to ML-DSA-65 if the runtime supports it (Node 24+).
       * Invalid names and algorithms the runtime cannot generate are
       * rejected at startup.
       */
      pluginTokenAlgorithm?:
        | 'ES256'
        | 'ES384'
        | 'ES512'
        | 'RS256'
        | 'RS384'
        | 'RS512'
        | 'PS256'
        | 'PS384'
        | 'PS512'
        | 'EdDSA'
        | 'Ed25519'
        | 'ML-DSA-44'
        | 'ML-DSA-65'
        | 'ML-DSA-87';

      /** Controls how to store keys for plugin-to-plugin auth */
      pluginKeyStore?:
        | { type: 'database' }
        | {
            type: 'static';
            static: {
              /**
               * Must be declared at least once and the first one will be used for signing.
               */
              keys: Array<{
                /**
                 * Path to the public key file in the SPKI format. Should be an absolute path.
                 */
                publicKeyFile: string;
                /**
                 * Path to the matching private key file in the PKCS#8 format. Should be an absolute path.
                 *
                 * The first array entry must specify a private key file, the rest must not.
                 */
                privateKeyFile?: string;
                /**
                 * ID to uniquely identify this key within the JWK set.
                 */
                keyId: string;
                /**
                 * JWS "alg" (Algorithm) Header Parameter value. Defaults to ES256.
                 * Must match the algorithm used to generate the keys in the provided files.
                 * The runtime must support the chosen algorithm.
                 */
                algorithm?:
                  | 'ES256'
                  | 'ES384'
                  | 'ES512'
                  | 'RS256'
                  | 'RS384'
                  | 'RS512'
                  | 'PS256'
                  | 'PS384'
                  | 'PS512'
                  | 'EdDSA'
                  | 'Ed25519'
                  | 'ML-DSA-44'
                  | 'ML-DSA-65'
                  | 'ML-DSA-87';
              }>;
            };
          };

      /**
       * Configures methods of external access, ie ways for callers outside of
       * the Backstage ecosystem to get authorized for access to APIs that do
       * not permit unauthorized access.
       */
      externalAccess?: Array<
        | {
            /**
             * This is the legacy service-to-service access method, where a set
             * of static keys were shared among plugins and used for symmetric
             * signing and verification. These correspond to the old
             * `backend.auth.keys` set and retain their behavior for backwards
             * compatibility. Please migrate to other access methods when
             * possible.
             *
             * Callers generate JWT tokens with the following payload:
             *
             * ```json
             * {
             *   "sub": "backstage-plugin",
             *   "exp": <epoch seconds one hour in the future>
             * }
             * ```
             *
             * And sign them with HS256, using the base64 decoded secret. The
             * tokens are then passed along with requests in the Authorization
             * header:
             *
             * ```
             * Authorization: Bearer eyJhbGciOiJIUzI...
             * ```
             */
            type: 'legacy';
            options: {
              /**
               * Any set of base64 encoded random bytes to be used as both the
               * signing and verification key. Should be sufficiently long so as
               * not to be easy to guess by brute force.
               *
               * Can be generated eg using
               *
               * ```sh
               * node -p 'require("crypto").randomBytes(24).toString("base64")'
               * ```
               *
               * @visibility secret
               */
              secret: string;

              /**
               * Sets the subject of the principal, when matching this token.
               * Useful for debugging and tracking purposes.
               */
              subject: string;
            };
            /**
             * Restricts what types of access that are permitted for this access
             * method. If no access restrictions are given, it'll have unlimited
             * access. This access restriction applies for the framework level;
             * individual plugins may have their own access control mechanisms
             * on top of this.
             */
            accessRestrictions?: Array<{
              /**
               * Permit access to make requests to this plugin.
               *
               * Can be further refined by setting additional fields below.
               */
              plugin: string;
              /**
               * If given, this method is limited to only performing actions
               * with these named permissions in this plugin.
               *
               * Note that this only applies where permissions checks are
               * enabled in the first place. Endpoints that are not protected by
               * the permissions system at all, are not affected by this
               * setting.
               */
              permission?: string | Array<string>;
              /**
               * If given, this method is limited to only performing actions
               * whose permissions have these attributes.
               *
               * Note that this only applies where permissions checks are
               * enabled in the first place. Endpoints that are not protected by
               * the permissions system at all, are not affected by this
               * setting.
               */
              permissionAttribute?: {
                /**
                 * One of more of 'create', 'read', 'update', or 'delete'.
                 */
                action?: string | Array<string>;
              };
            }>;
          }
        | {
            /**
             * This access method consists of random static tokens that can be
             * handed out to callers.
             *
             * The tokens are then passed along verbatim with requests in the
             * Authorization header:
             *
             * ```
             * Authorization: Bearer eZv5o+fW3KnR3kVabMW4ZcDNLPl8nmMW
             * ```
             */
            type: 'static';
            options: {
              /**
               * A raw token that can be any string, but for security reasons
               * should be sufficiently long so as not to be easy to guess by
               * brute force.
               *
               * Can be generated eg using
               *
               * ```sh
               * node -p 'require("crypto").randomBytes(24).toString("base64")'
               * ```
               *
               * Since the tokens can be any string, you are free to add
               * additional identifying data to them if you like. For example,
               * adding a `freben-local-dev-` prefix for debugging purposes to a
               * token that you know will be handed out for use as a personal
               * access token during development.
               *
               * @visibility secret
               */
              token: string;

              /**
               * Sets the subject of the principal, when matching this token.
               * Useful for debugging and tracking purposes.
               */
              subject: string;
            };
            /**
             * Restricts what types of access that are permitted for this access
             * method. If no access restrictions are given, it'll have unlimited
             * access. This access restriction applies for the framework level;
             * individual plugins may have their own access control mechanisms
             * on top of this.
             */
            accessRestrictions?: Array<{
              /**
               * Permit access to make requests to this plugin.
               *
               * Can be further refined by setting additional fields below.
               */
              plugin: string;
              /**
               * If given, this method is limited to only performing actions
               * with these named permissions in this plugin.
               *
               * Note that this only applies where permissions checks are
               * enabled in the first place. Endpoints that are not protected by
               * the permissions system at all, are not affected by this
               * setting.
               */
              permission?: string | Array<string>;
              /**
               * If given, this method is limited to only performing actions
               * whose permissions have these attributes.
               *
               * Note that this only applies where permissions checks are
               * enabled in the first place. Endpoints that are not protected by
               * the permissions system at all, are not affected by this
               * setting.
               */
              permissionAttribute?: {
                /**
                 * One of more of 'create', 'read', 'update', or 'delete'.
                 */
                action?: string | Array<string>;
              };
            }>;
          }
        | {
            /**
             * This access method consists of a JWKS endpoint that can be used to
             * verify JWT tokens.
             *
             * Callers generate JWT tokens via 3rd party tooling
             * and pass them in the Authorization header:
             *
             * ```
             * Authorization: Bearer eZv5o+fW3KnR3kVabMW4ZcDNLPl8nmMW
             * ```
             */
            type: 'jwks';
            options: {
              /**
               * The full URL of the JWKS endpoint.
               */
              url: string;
              /**
               * Sets the algorithm(s) that should be used to verify the JWT tokens.
               * The passed JWTs must have been signed using one of the listed algorithms.
               */
              algorithm?: string | string[];
              /**
               * Sets the issuer(s) that should be used to verify the JWT tokens.
               * Passed JWTs must have an `iss` claim which matches one of the specified issuers.
               */
              issuer?: string | string[];
              /**
               * Sets the audience(s) that should be used to verify the JWT tokens.
               * The passed JWTs must have an "aud" claim that matches one of the audiences specified,
               * or have no audience specified.
               */
              audience?: string | string[];
              /**
               * Sets an optional subject prefix. Passes the subject to called plugins.
               * Useful for debugging and tracking purposes.
               */
              subjectPrefix?: string;
              /**
               * Restricts which callers are accepted based on the claims in their JWT.
               *
               * @remarks
               *
               * The value should be a filter predicate expression, which is
               * evaluated against the verified JWT payload. Tokens that do not
               * match the predicate are rejected. The `scope` claim, if it is a
               * space-delimited string, is split into an array before evaluation
               * so that individual scopes can be matched using `$contains`.
               *
               * @example
               *
               * ```yaml
               * claims:
               *   department: platform
               *   tier: { $in: [gold, silver] }
               *   scope: { $contains: catalog:read }
               * ```
               */
              claims?: FilterPredicate;
            };
            /**
             * Restricts what types of access that are permitted for this access
             * method. If no access restrictions are given, it'll have unlimited
             * access. This access restriction applies for the framework level;
             * individual plugins may have their own access control mechanisms
             * on top of this.
             */
            accessRestrictions?: Array<{
              /**
               * Permit access to make requests to this plugin.
               *
               * Can be further refined by setting additional fields below.
               */
              plugin: string;
              /**
               * If given, this method is limited to only performing actions
               * with these named permissions in this plugin.
               *
               * Note that this only applies where permissions checks are
               * enabled in the first place. Endpoints that are not protected by
               * the permissions system at all, are not affected by this
               * setting.
               */
              permission?: string | Array<string>;
              /**
               * If given, this method is limited to only performing actions
               * whose permissions have these attributes.
               *
               * Note that this only applies where permissions checks are
               * enabled in the first place. Endpoints that are not protected by
               * the permissions system at all, are not affected by this
               * setting.
               */
              permissionAttribute?: {
                /**
                 * One of more of 'create', 'read', 'update', or 'delete'.
                 */
                action?: string | Array<string>;
              };
            }>;
          }
      >;
    };

    /** Database connection configuration, select base database type using the `client` field */
    database: {
      /** Default database client to use */
      client: 'better-sqlite3' | 'sqlite3' | 'pg' | 'embedded-postgres';
      /**
       * Base database connection string, or object with individual connection properties
       * @visibility secret
       */
      connection?:
        | string
        | {
            /**
             * The specific config for Azure database for PostgreSQL connections with Entra authentication
             */
            type: 'azure';
            /**
             * Optional Azure token credential configuration
             */
            tokenCredential?: {
              /**
               * How early before an access token expires to refresh it with a new one.
               * Defaults to 5 minutes
               * Supported formats:
               * - A string in the format of '1d', '2 seconds' etc. as supported by the `ms` library.
               * - A standard ISO formatted duration string, e.g. 'P2DT6H' or 'PT1M'.
               * - An object with individual units (in plural) as keys, e.g. `{ days: 2, hours: 6 }`.
               */
              tokenRenewableOffsetTime?: string | HumanDuration;
              clientId?: string;
              /**
               * @visibility secret
               */
              clientSecret?: string;
              tenantId?: string;
            };
          }
        | {
            /**
             * The specific config for cloudsql connections
             */
            type: 'cloudsql';
            /**
             * The instance connection name for the cloudsql instance, e.g. `project:region:instance`
             */
            instance: string;
            /**
             * The ip address type to use for the connection. Defaults to 'PUBLIC'
             */
            ipAddressType?: 'PUBLIC' | 'PRIVATE' | 'PSC';
          }
        | {
            /**
             * The specific config for AWS RDS connections with IAM authentication.
             * Requires the `@aws-sdk/rds-signer` package to be installed.
             * The IAM role or user must have the `rds-db:connect` permission for the database user.
             */
            type: 'rds';
            /**
             * The hostname of the RDS instance.
             */
            host: string;
            /**
             * The port number the database is listening on.
             */
            port: number;
            /**
             * The database user to authenticate as. This user must have the `rds_iam` role granted.
             */
            user: string;
            /**
             * The AWS region where the RDS instance is located.
             * Falls back to the AWS_REGION or AWS_DEFAULT_REGION environment variables if not set.
             */
            region?: string;
            /**
             * Other connection settings
             */
            [key: string]: unknown;
          }
        | {
            /**
             * The rest config for default, regular connections
             */
            type?: 'default';
            /**
             * Password that belongs to the client User
             * @visibility secret
             */
            password?: string;
            /**
             * Other connection settings
             */
            [key: string]: unknown;
          };
      /** Database name prefix override */
      prefix?: string;
      /**
       * Whether to run a query every minute for each plugin database client to
       * keep its connections active. Defaults to false.
       */
      keepalive?: boolean;
      /**
       * Prefix for schema names when using pluginDivisionMode: schema.
       * @default ''
       */
      schemaPrefix?: string;
      /**
       * Whether to ensure the given database exists by creating it if it does not.
       * Defaults to true if unspecified.
       */
      ensureExists?: boolean;
      /**
       * Whether to ensure the given database schema exists by creating it if it does not.
       * Defaults to false if unspecified.
       *
       * NOTE: Currently only supported by the `pg` client when pluginDivisionMode: schema
       */
      ensureSchemaExists?: boolean;
      /**
       * How plugins databases are managed/divided in the provided database instance.
       *
       * `database` -> Plugins are each given their own database to manage their schemas/tables.
       *
       * `schema` -> Plugins will be given their own schema (in the specified/default database)
       *             to manage their tables.
       *
       * NOTE: Currently only supported by the `pg` client.
       *
       * @default database
       */
      pluginDivisionMode?: 'database' | 'schema';
      /** Configures the ownership of newly created schemas in pg databases. */
      role?: string;
      /**
       * Arbitrary config object to pass to knex when initializing
       * (https://knexjs.org/#Installation-client). Most notable is the debug
       * and asyncStackTraces booleans
       */
      knexConfig?: object;
      /** Skip running database migrations. */
      skipMigrations?: boolean;
      /** Plugin specific database configuration and client override */
      plugin?: {
        [pluginId: string]: {
          /** Database client override */
          client?: 'better-sqlite3' | 'sqlite3' | 'pg';
          /**
           * Database connection string or Knex object override
           * @visibility secret
           */
          connection?:
            | string
            | {
                /**
                 * The specific config for cloudsql connections
                 */
                type: 'cloudsql';
                /**
                 * The instance connection name for the cloudsql instance, e.g. `project:region:instance`
                 */
                instance: string;
              }
            | {
                /**
                 * Password that belongs to the client User
                 * @visibility secret
                 */
                password?: string;
                /**
                 * Other connection settings
                 */
                [key: string]: unknown;
              };

          /**
           * Whether to ensure the given database exists by creating it if it does not.
           * Defaults to base config if unspecified.
           */
          ensureExists?: boolean;
          /**
           * Whether to ensure the given database schema exists by creating it if it does not.
           * Defaults to false if unspecified.
           *
           * NOTE: Currently only supported by the `pg` client when pluginDivisionMode: schema
           */
          ensureSchemaExists?: boolean;
          /**
           * Arbitrary config object to pass to knex when initializing
           * (https://knexjs.org/#Installation-client). Most notable is the
           * debug and asyncStackTraces booleans.
           *
           * This is merged recursively into the base knexConfig
           */
          knexConfig?: object;
          /** Configures the ownership of newly created schemas in pg databases. */
          role?: string;
          /** Skip running database migrations. */
          skipMigrations?: boolean;
        };
      };
    };

    /** Cache connection configuration, select cache type using the `store` field */
    cache?:
      | {
          store: 'memory';
          /** An optional default TTL (in milliseconds, if given as a number). */
          defaultTtl?: number | HumanDuration | string;
        }
      | {
          store: 'redis';
          /**
           * A redis connection string in the form `redis://user:pass@host:port`,
           * or an object with connection options passed directly to the underlying
           * client (e.g. `{ url: 'redis://localhost:6379', pingInterval: 60000 }`).
           * The object form is only supported for the Redis store.
           * @visibility secret
           */
          connection:
            | string
            | {
                /**
                 * The Redis connection URL.
                 */
                url: string;
                /**
                 * Other connection settings
                 */
                [key: string]: unknown;
              };
          /** An optional default TTL (in milliseconds, if given as a number). */
          defaultTtl?: number | HumanDuration | string;
          redis?: {
            /**
             * An optional Redis client configuration.  These options are passed to the `@keyv/redis` client.
             */
            client?: {
              /**
               * Namespace for the current instance.
               */
              namespace?: string;
              /**
               * Separator to use between namespace and key.
               */
              keyPrefixSeparator?: string;
              /**
               * Number of keys to delete in a single batch.
               */
              clearBatchSize?: number;
              /**
               * Enable Unlink instead of using Del for clearing keys. This is more performant but may not be supported by all Redis versions.
               */
              useUnlink?: boolean;
              /**
               * Whether to allow clearing all keys when no namespace is set.
               * If set to true and no namespace is set, iterate() will return all keys.
               * Defaults to `false`.
               */
              noNamespaceAffectsAll?: boolean;
            };
            /**
             * An optional Redis cluster configuration.
             */
            cluster?: {
              /**
               * Cluster configuration options to be passed to the `@keyv/redis` client (and node-redis under the hood)
               * https://github.com/redis/node-redis/blob/master/docs/clustering.md
               *
               * @visibility secret
               */
              rootNodes: Array<object>;
              /**
               * Cluster node default configuration options to be passed to the `@keyv/redis` client (and node-redis under the hood)
               * https://github.com/redis/node-redis/blob/master/docs/clustering.md
               *
               * @visibility secret
               */
              defaults?: Partial<object>;
              /**
               * When `true`, `.connect()` will only discover the cluster topology, without actually connecting to all the nodes.
               * Useful for short-term or PubSub-only connections.
               */
              minimizeConnections?: boolean;
              /**
               * When `true`, distribute load by executing readonly commands (such as `GET`, `GEOSEARCH`, etc.) across all cluster nodes. When `false`, only use master nodes.
               */
              useReplicas?: boolean;
              /**
               * The maximum number of times a command will be redirected due to `MOVED` or `ASK` errors.
               */
              maxCommandRedirections?: number;
            };
          };
        }
      | {
          store: 'valkey';
          /**
           * A valkey connection string in the form `redis://user:pass@host:port`.
           * @visibility secret
           */
          connection: string;
          /** An optional default TTL (in milliseconds, if given as a number). */
          defaultTtl?: number | HumanDuration | string;
          valkey?: {
            /**
             * An optional Valkey client configuration.  These options are passed to the `@keyv/valkey` client.
             */
            client?: {
              /**
               * Namespace and separator used for prefixing keys.
               */
              keyPrefix?: string;
            };
            /**
             * An optional Valkey cluster (redis cluster under the hood) configuration.
             */
            cluster?: {
              /**
               * Cluster startup nodes. Each entry is either a connection URL
               * (`redis://user:pass@host:port`) or an object of iovalkey
               * connection options (such as `host` and `port`). Passed to the
               * iovalkey `Cluster` client used by the `@keyv/valkey` store.
               * Credentials in a node entry only apply to that node; nodes
               * discovered through `CLUSTER SLOTS` only receive the options
               * in `defaults`. Unless every node of the cluster is listed,
               * put `username` and `password` under `defaults`.
               *
               * @visibility secret
               */
              rootNodes: Array<object | string>;
              /**
               * Cluster node default configuration options to be passed to the `@keyv/redis` client (and node-redis under the hood)
               * https://github.com/redis/node-redis/blob/master/docs/clustering.md
               *
               * @visibility secret
               */
              defaults?: Partial<object>;
              /**
               * When `true`, `.connect()` will only discover the cluster topology, without actually connecting to all the nodes.
               * Useful for short-term or PubSub-only connections.
               */
              minimizeConnections?: boolean;
              /**
               * When `true`, distribute load by executing readonly commands (such as `GET`, `GEOSEARCH`, etc.) across all cluster nodes. When `false`, only use master nodes.
               */
              useReplicas?: boolean;
              /**
               * The maximum number of times a command will be redirected due to `MOVED` or `ASK` errors.
               */
              maxCommandRedirections?: number;
              /**
               * Controls the cluster-level ready check performed when connecting.
               * The check issues a `CLUSTER INFO` command, which may not be
               * allowed by ACL users that only permit data-plane commands, so
               * it can be set to `false` to skip that check for such
               * deployments. Note that cluster topology discovery still uses
               * `CLUSTER SLOTS`, which must remain permitted. Node-level ready
               * checks are configured separately via `defaults.enableReadyCheck`.
               */
              enableReadyCheck?: boolean;
              /**
               * When `false`, commands sent while the cluster client is not
               * yet ready are rejected immediately instead of being queued.
               * Useful when cache callers prefer fast failures (or their own
               * timeouts) over stalled requests during cluster startup and
               * reconnection. Note that with `minimizeConnections` enabled
               * the client only starts connecting when the first command is
               * issued, so that first command is always rejected when this
               * option is `false`. This applies to the cluster client's own
               * queue only; the underlying node connections always keep an
               * offline queue.
               */
              enableOfflineQueue?: boolean;
            };
          };
        }
      | {
          store: 'memcache';
          /**
           * A memcache connection string in the form `user:pass@host:port`.
           * @visibility secret
           */
          connection: string;
          /** An optional default TTL (in milliseconds). */
          defaultTtl?: number | HumanDuration | string;
        }
      | {
          /**
           * Infinispan cache store configuration.
           * @see https://docs.jboss.org/infinispan/hotrod-clients/javascript/1.0/apidocs/module-infinispan.html
           */
          store: 'infinispan';

          /**
           * An optional default TTL (in milliseconds).
           */
          defaultTtl?: number | HumanDuration | string;

          /**
           * Configuration for the Infinispan cache store.
           */
          infinispan?: {
            /**
             * Version of client/server protocol.
             * @default '2.9' is the latest version.
             */
            version?: '2.9' | '2.5' | '2.2';

            /**
             * Infinispan Cache Name if not provided default is `cache` recommended to set this.
             */
            cacheName?: string;

            /**
             * Optional number of retries for operation.
             * Defaults to 3.
             */
            maxRetries?: number;

            /**
             * Optional flag to controls whether the client deals with topology updates or not.
             * @default true
             */
            topologyUpdates?: boolean;

            /**
             * Media type of the cache contents.
             * @default 'text/plain'
             */
            mediaType?: 'text/plain' | 'application/json';

            /**
             * Optional data format configuration.
             * If not provided, defaults to text/plain for both key and value.
             */
            dataFormat?: {
              /**
               * Type of the key in the cache.
               * @default 'text/plain'
               */
              keyType?: 'text/plain' | 'application/json';
              /**
               * Type of the value in the cache.
               * @default 'text/plain'
               */
              valueType?: 'text/plain' | 'application/json';
            };
            /**
             * Infinispan server host and port configuration.
             * If this is an array, the client will connect to all servers in the list based on TOPOLOGY_AWARE routing.
             * If this is a single object, it will be used as the default server.
             */
            servers?:
              | Array<{
                  /**
                   * Infinispan server host.
                   */
                  host: string;
                  /**
                   * Infinispan server port (Hot Rod protocol). Defaults to `11222`.
                   */
                  port?: number;
                }>
              | {
                  /**
                   * Infinispan server host. Defaults to `127.0.0.1`.
                   */
                  host?: string;
                  /**
                   * Infinispan server port (Hot Rod protocol). Defaults to `11222`.
                   */
                  port?: number;
                };
            authentication?: {
              /**
               * Enable authentication. Defaults to `false`.
               */
              enabled?: boolean;
              /**
               * Select the SASL mechanism to use. Can be one of PLAIN, DIGEST-MD5, SCRAM-SHA-1, SCRAM-SHA-256, SCRAM-SHA-384, SCRAM-SHA-512, EXTERNAL, OAUTHBEARER
               */
              saslMechanism?: string;
              /**
               * userName for authentication.
               */
              userName?: string;
              /**
               * Password for authentication.
               * @visibility secret
               */
              password?: string;
              /**
               * The OAuth token. Required by the OAUTHBEARER mechanism.
               * @visibility secret
               */
              token?: string;
              /**
               * The SASL authorization ID.
               */
              authzid?: string;
            };

            /**
             * TLS/SSL configuration.
             */
            ssl?: {
              /**
               * Enable ssl connection. Defaults to `false`.
               * @default false
               */
              enabled?: boolean;

              /**
               * Optional field with secure protocol in use.
               * @default TLSv1_2_method
               */
              secureProtocol?: string;

              /**
               * Optional paths of trusted SSL certificates.
               */
              trustCerts?: Array<string>;

              clientAuth?: {
                /**
                 * Optional path to client authentication key
                 */
                key?: string;
                /**
                 * Optional password for client key
                 */
                passphrase?: string;
                /**
                 * Optional client certificate
                 */
                cert?: string;
              };

              /**
               * Optional SNI host name.
               */
              sniHostName?: string;

              /**
               * Optional crypto store configuration.
               */
              cryptoStore?: {
                /** Optional crypto store path. */
                path?: string;
                /** Optional password for crypto store. */
                passphrase?: string;
              };
            };

            /**
             * Optional additional clusters for cross-site failovers.
             * Array.<Cluster>
             */
            clusters?: Array<{
              /**
               * Optional Cluster name
               */
              name?: string;

              /**
               * Cluster servers details.
               * Array.<ServerAddress>
               */
              servers: Array<{
                /**
                 * Infinispan cluster server host.
                 */
                host: string;
                /**
                 * Infinispan server port (Hot Rod protocol). Defaults to `11222`.
                 */
                port?: number;
              }>;
            }>;
          };
        };

    cors?: {
      origin?: string | string[];
      methods?: string | string[];
      allowedHeaders?: string | string[];
      exposedHeaders?: string | string[];
      credentials?: boolean;
      maxAge?: number;
      preflightContinue?: boolean;
      optionsSuccessStatus?: number;
    };

    /**
     * Content Security Policy options.
     *
     * The keys are the plain policy ID, e.g. "upgrade-insecure-requests". The
     * values are on the format that the helmet library expects them, as an
     * array of strings. There is also the special value false, which means to
     * remove the default value that Backstage puts in place for that policy.
     */
    csp?: { [policyId: string]: string[] | false };

    /**
     * Referrer Policy options
     */
    referrer?: {
      policy: string[];
    };

    /**
     * Options for the health check service and endpoint.
     */
    health?: {
      /**
       * Additional headers to always include in the health check response.
       *
       * It can be a good idea to set a header that uniquely identifies your service
       * in a multi-service environment. This ensures that the health check that is
       * configured for your service is actually hitting your service and not another.
       *
       * For example, if using Envoy you can use the `service_name_matcher` configuration
       * and set the `x-envoy-upstream-healthchecked-cluster` header to a matching value.
       */
      headers?: { [name: string]: string };
    };

    /**
     * Options for the metrics service.
     */
    metrics?: {
      /**
       * Plugin-specific metrics configuration. Each plugin can override meter metadata.
       */
      plugin?: {
        [pluginId: string]: {
          /**
           * Meter configuration for this plugin.
           */
          meter?: {
            /**
             * Custom meter name. If not set, defaults to backstage-plugin-{pluginId}.
             */
            name?: string;
            /**
             * Version for the meter.
             */
            version?: string;
            /**
             * Schema URL for the meter.
             */
            schemaUrl?: string;
          };
        };
      };
    };

    /**
     * Tracing-related backend configuration. Honored by Backstage backend
     * plugins that emit OpenTelemetry trace spans.
     */
    tracing?: {
      /**
       * Opt-in capture of attributes that may identify users or contain
       * sensitive data on backend trace spans.
       */
      capture?: {
        /**
         * When true, backend plugins emitting trace spans for authenticated
         * requests SHOULD include the authenticated principal's identity as
         * `enduser.id` (the user entity ref for a user principal, or the
         * service subject for a service principal). Defaults to false.
         */
        endUser?: boolean;
      };
      /**
       * Plugin-specific tracing configuration. Each plugin can override
       * tracer instrumentation scope metadata.
       */
      plugin?: {
        [pluginId: string]: {
          /**
           * Tracer configuration for this plugin.
           */
          tracer?: {
            /**
             * Custom tracer name. If not set, defaults to
             * backstage-plugin-{pluginId}.
             */
            name?: string;
            /**
             * Version for the tracer.
             */
            version?: string;
            /**
             * Schema URL for the tracer.
             */
            schemaUrl?: string;
          };
        };
      };
    };

    /**
     * Options to configure the default RootLoggerService.
     */
    logger?: {
      /**
       * Configures the global log level for messages.
       *
       * This can also be configured using the LOG_LEVEL environment variable, which
       * takes precedence over this configuration.
       *
       * Defaults to 'info'.
       */
      level?: 'debug' | 'info' | 'warn' | 'error';

      /**
       * Additional metadata to include with every log entry.
       */
      meta?: JsonObject;

      /**
       * List of logger overrides.
       *
       * Can be used to configure a different level for logs matching certain criteria.
       * For example, it can be used to ignore 'info' logs of given plugins.
       *
       * @example
       *
       * ```yaml
       * logger:
       *   level: info
       *   overrides:
       *     # For catalog and auth plugins, messages less important than 'warn' will be ignored.
       *     - matchers:
       *         plugin: [catalog, auth]
       *       level: warn
       *     # Ignore all messages that starts with 'Forget'
       *     - matchers:
       *         message: '/^Forget/'
       *       level: warn
       * ```
       */
      overrides?: Array<{
        /**
         * Conditions that must be met to override the log level.
         *
         * A matcher can be:
         *
         * - A string (exact match or regex pattern delimited by slashes, e.g. `/pattern/`)
         * - A non-string value (compared by strict equality)
         * - An array of matchers (returns true if any matcher matches)
         */
        matchers: JsonObject;

        /**
         * Log level to use for matched entries.
         */
        level: 'debug' | 'info' | 'warn' | 'error';
      }>;

      /**
       * List of values to allow through redaction.
       *
       * This makes it possible to avoid redacting certain values that are known to be safe to log.
       *
       * @visibility backend
       */
      redactAllowlist?: string[];
    };

    /**
     * Rate limiting options. Defining this as `true` will enable rate limiting with default values.
     */
    rateLimit?:
      | true
      | {
          store?:
            | {
                type: 'redis';
                connection: string;
              }
            | {
                type: 'memory';
              };
          /**
           * Enable/disable global rate limiting. If this is disabled, plugin specific rate limiting must be
           * used.
           */
          global?: boolean;
          /**
           * Time frame in milliseconds or as human duration for which requests are checked/remembered.
           * Defaults to one minute.
           */
          window?: string | HumanDuration;
          /**
           * The maximum number of connections to allow during the `window` before rate limiting the client.
           * Defaults to 5.
           */
          incomingRequestLimit?: number;
          /**
           * Whether to pass requests in case of store failure.
           * Defaults to false.
           */
          passOnStoreError?: boolean;
          /**
           * List of allowed IP addresses that are not rate limited.
           * Defaults to [127.0.0.1, 0:0:0:0:0:0:0:1, ::1].
           */
          ipAllowList?: string[];
          /**
           * Skip rate limiting for requests that have been successful.
           * Defaults to false.
           */
          skipSuccessfulRequests?: boolean;
          /**
           * Skip rate limiting for requests that have failed.
           * Defaults to false.
           */
          skipFailedRequests?: boolean;
          /** Plugin specific rate limiting configuration */
          plugin?: {
            [pluginId: string]: {
              /**
               * Time frame in milliseconds or as human duration for which requests are checked/remembered.
               * Defaults to one minute.
               */
              window?: string | HumanDuration;
              /**
               * The maximum number of connections to allow during the `window` before rate limiting the client.
               * Defaults to 5.
               */
              incomingRequestLimit?: number;
              /**
               * Whether to pass requests in case of store failure.
               * Defaults to false.
               */
              passOnStoreError?: boolean;
              /**
               * List of allowed IP addresses that are not rate limited.
               * Defaults to [127.0.0.1, 0:0:0:0:0:0:0:1, ::1].
               */
              ipAllowList?: string[];
              /**
               * Skip rate limiting for requests that have been successful.
               * Defaults to false.
               */
              skipSuccessfulRequests?: boolean;
              /**
               * Skip rate limiting for requests that have failed.
               * Defaults to false.
               */
              skipFailedRequests?: boolean;
            };
          };
        };

    /**
     * Configuration related to URL reading, used for example for reading catalog info
     * files, scaffolder templates, and techdocs content.
     */
    reading?: {
      /**
       * A list of targets to allow outgoing requests to. Users will be able to make
       * requests on behalf of the backend to the targets that are allowed by this list.
       */
      allow?: Array<{
        /**
         * A host to allow outgoing requests to, being either a full host or
         * a subdomain wildcard pattern with a leading `*`. For example `example.com`
         * and `*.example.com` are valid values, `prod.*.example.com` is not.
         * The host may also contain a port, for example `example.com:8080`.
         */
        host: string;

        /**
         * An optional list of paths. When present, only targets matching an exact path
         * or a path below it at a segment boundary are allowed. For example, `/mydir`
         * allows `/mydir` and `/mydir/a`, but blocks `/mydir2`. A trailing slash excludes
         * the exact path without the slash, so `/mydir/` allows `/mydir/a` but not
         * `/mydir`.
         */
        paths?: string[];
      }>;
    };
  };

  /**
   * Options used by the default discovery service.
   */
  discovery?: {
    /**
     * A list of target base URLs and their associated plugins.
     *
     * @example
     *
     * ```yaml
     * discovery:
     *   endpoints:
     *     - target: https://internal.example.com/internal-catalog
     *       plugins: [catalog]
     *     - target: https://internal.example.com/secure/api/{{pluginId}}
     *       plugins: [auth, permission]
     *     - target:
     *         internal: http+srv://backstage-plugin-{{pluginId}}.http.${SERVICE_DOMAIN}/search
     *         external: https://example.com/search
     *       plugins: [search]
     * ```
     */
    endpoints: Array<{
      /**
       * The target base URL to use for the given set of plugins. Note that this
       * needs to be a full URL including the protocol and path parts that fully
       * address the root of a plugin's API endpoints.
       *
       * @remarks
       *
       * Can be either a single URL or an object where you can explicitly give a
       * dedicated URL for internal (as seen from the backend) and/or external (as
       * seen from the frontend) lookups.
       *
       * The default behavior is to use the backend base URL for external lookups,
       * and a URL formed from the `.listen` and `.https` configs for internal
       * lookups. Adding discovery endpoints as described here overrides one or both
       * of those behaviors for a given set of plugins.
       *
       * URLs can be in the form of a regular HTTP or HTTPS URL if you are using
       * A/AAAA/CNAME records or IP addresses. Specifically for internal URLs, if
       * you add `+src` to the protocol part then the hostname is treated as an SRV
       * record name and resolved. For example, if you pass in
       * `http+srv://<srv-record>/path` then the record part is resolved into an
       * actual host and port (with random weighted choice as usual when there is
       * more than one match).
       *
       * Any strings with `{{pluginId}}` or `{{ pluginId }}` placeholders in them
       * will have them replaced with the plugin ID.
       *
       * Example URLs:
       *
       * - `https://internal.example.com/secure/api/{{pluginId}}`
       * - `http+srv://backstage-plugin-{{pluginId}}.http.${SERVICE_DOMAIN}/api/{{pluginId}}`
       *   (can only be used in the `internal` key)
       */
      target: string | { internal?: string; external?: string };
      /**
       * Array of plugins which use that target base URL.
       *
       * The special value `*` can be used to match all plugins.
       */
      plugins: string[];
    }>;
  };
}
