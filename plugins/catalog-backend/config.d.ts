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

import { HumanDuration } from '@backstage/types';

export interface Config {
  /**
   * Configuration options for the catalog plugin.
   */
  catalog?: {
    /**
     * Rules to apply to all catalog entities, from any location.
     *
     * An undefined list of matchers means match all, an empty list of
     * matchers means match none.
     *
     * This is commonly used to put in what amounts to an allowlist of kinds
     * that regular users of Backstage are permitted to register locations
     * for. This can be used to stop them from registering yaml files
     * describing for example a Group entity called "admin" that they make
     * themselves members of, or similar.
     */
    rules?: Array<{
      /**
       * Allow entities of these particular kinds.
       *
       * E.g. ["Component", "API", "Template", "Location"]
       *
       * You can also specify the type of the entity by using an object with `kind` and optional `spec.type` properties.
       * E.g. [{ kind: "Component", 'spec.type': "service" }]
       */
      allow: Array<string | { kind: string; 'spec.type'?: string }>;
      /**
       * Limit this rule to a specific location
       *
       * Example with a fixed location
       *  { "type": "url", "exact": "https://github.com/a/b/blob/file.yaml"}
       *
       * Example using a Regex
       *  { "type": "url", "pattern": "https://github.com/org/*\/blob/master/*.yaml"}
       *
       * Using both exact and pattern will result in an error starting the application
       */
      locations?: Array<{
        /**
         * The type of location, e.g. "url".
         */
        type: string;
        /**
         * The exact location, e.g.
         * "https://github.com/org/repo/blob/master/users.yaml".
         *
         * The exact location can also be used to match on locations
         * that contain glob characters themselves, e.g.
         * "https://github.com/org/*\/blob/master/*.yaml".
         */
        exact?: string;
        /**
         * The pattern allowed for the location, e.g.
         * "https://github.com/org/*\/blob/master/*.yaml".
         */
        pattern?: string;
      }>;
    }>;

    /**
     * Readonly defines whether the catalog allows writes after startup.
     *
     * Setting 'readonly=false' allows users to register their own components.
     * This is the default value.
     *
     * Setting 'readonly=true' configures catalog to only allow reads. This can
     * be used in combination with static locations to only serve operator
     * provided locations. Effectively this removes the ability to register new
     * components to a running backstage instance.
     */
    readonly?: boolean;

    /**
     * A set of static locations that the catalog shall always keep itself
     * up-to-date with. This is commonly used for large, permanent integrations
     * that are defined by the Backstage operators at an organization, rather
     * than individual things that users register dynamically.
     *
     * These have (optional) rules of their own. These override what the global
     * rules above specify. This way, you can prevent everybody from register
     * e.g. User and Group entities, except for one or a few static locations
     * that have those two kinds explicitly allowed.
     *
     * For example:
     *
     * ```yaml
     * rules:
     *   - allow: [Component, API, Template, Location]
     * locations:
     *   - type: url
     *     target: https://github.com/org/repo/blob/master/users.yaml
     *     rules:
     *       - allow: [User, Group]
     *   - type: url
     *     target: https://github.com/org/repo/blob/master/systems.yaml
     *     rules:
     *       - allow: [System]
     * ```
     */
    locations?: Array<{
      /**
       * The type of location, e.g. "url".
       */
      type: string;
      /**
       * The target URL of the location, e.g.
       * "https://github.com/org/repo/blob/master/users.yaml".
       */
      target: string;
      /**
       * Optional extra rules that apply to this particular location.
       *
       * These override the global rules above.
       */
      rules?: Array<{
        /**
         * Allow entities of these particular kinds.
         *
         * E.g. ["Group", "User"]
         */
        allow: Array<string>;
      }>;
    }>;

    /**
     * Disables the default backstage processors.
     *
     * Enabling this option allows more complete control of which processors are included
     * in the backstage processing loop.
     *
     */
    disableDefaultProcessors?: boolean;

    /**
     * The strategy to use for entities that are orphaned, i.e. no longer have
     * any other entities or providers referencing them. The default value is
     * "delete".
     */
    orphanStrategy?: 'keep' | 'delete';

    /**
     * The strategy to use for entities that are referenced by providers that are orphaned,
     * i.e. entities with no providers currently configured in the catalog. The default value is
     * "delete".
     */
    orphanProviderStrategy?: 'keep' | 'delete';

    /**
     * The strategy to use when stitching together the final entities.
     */
    stitchingStrategy?: {
      /** Interval between queue polls. Must be greater than zero. */
      pollingInterval?: HumanDuration | string;
      /**
       * Lease duration before unfinished work can be reclaimed. Must be greater
       * than zero. This does not cancel an attempt when its lease expires.
       */
      stitchTimeout?: HumanDuration | string;
    };

    /**
     * The strategy to use when there is a conflict with a location being registered.
     *
     * The default value is "reject".
     *
     * The "refresh" strategy will refresh the existing location instead of throwing a conflict error.
     */
    defaultLocationConflictStrategy?: 'refresh' | 'reject';

    /**
     * The interval at which the catalog should process its entities.
     * @remarks
     *
     * Example:
     *
     * ```yaml
     * catalog:
     *   processingInterval: { minutes: 30 }
     * ```
     *
     * or to disabled processing:
     *
     * ```yaml
     * catalog:
     *  processingInterval: false
     * ```
     *
     * Note that this is only a suggested minimum, and the actual interval may
     * be longer. Internally, the catalog will scale up this number by a small
     * factor and choose random numbers in that range to spread out the load. If
     * the catalog is overloaded and cannot process all entities during the
     * interval, the time taken between processing runs of any given entity may
     * also be longer than specified here.
     *
     * Setting this value too low risks exhausting rate limits on external
     * systems that are queried by processors, such as version control systems
     * housing catalog-info files.
     */
    processingInterval?: HumanDuration | false;

    /**
     * Provider-specific additional configuration options.
     */
    providerOptions?: {
      /**
       * Key is the provider name, value is an object with additional configuration
       */
      [name: string]: {
        /**
         * Determines whether this provider is disabled or not. If not specified,
         * defaults to false.
         */
        disabled?: boolean;
      };
    };

    /**
     * Processor-specific additional configuration options.
     */
    processorOptions?: {
      /**
       * Key is the processor name, value is an object with additional configuration
       */
      [name: string]: {
        /**
         * Determines whether this processor is disabled or not. If not specified,
         * defaults to false.
         */
        disabled?: boolean;
        /**
         * The default priority is 20, and lower value means that the processor runs earlier.
         */
        priority?: number;
      };
    };

    /**
     * Settings that control what to do when receiving messages from the SCM
     * events service.
     *
     * @defaultValue false
     * @remarks
     *
     * This is primarily meant to affect builtin providers in the catalog
     * backend such as the location handler, but other providers and processors
     * may also read this configuration.
     *
     * If set to false, disable all handling of SCM events.
     *
     * If set to true, enable all default handling of SCM events. Note that the
     * set of default handling can change over time.
     *
     * You can also configure individual handlers one by one.
     */
    scmEvents?:
      | boolean
      | {
          /**
           * Trigger refreshes (reprocessing) of entities that are affected by an
           * SCM event. This may include source control file content changes,
           * repository status changes, etc.
           *
           * @defaultValue true
           */
          refresh?: boolean;
          /**
           * Unregister entities that are deleted as a result of an SCM event.
           *
           * @defaultValue true
           */
          unregister?: boolean;
          /**
           * Move entities that are moved as a result of an SCM event.
           *
           * @defaultValue true
           */
          move?: boolean;
        };

    /**
     * Configuration options for catalog entity placeholder resolution
     * (`$yaml`, `$json`, `$text`, and custom placeholder resolvers).
     */
    placeholders?: {
      /**
       * Controls whether placeholders may reference files outside the entity's
       * own repository.
       *
       * - `'same-repository'` (default): Placeholders targeting a configured
       *   SCM integration or the entity's own host may only reference files
       *   within the same repository as the entity, unless permitted by `allow`
       *   or a registered `PlaceholderAccessPolicy`.
       * - `'same-integration'`: Allows placeholders to reference any repository
       *   on the same host and protocol as the entity's location when it
       *   belongs to a configured SCM integration, while still blocking
       *   cross-host reads to other configured SCM integrations unless
       *   permitted by `allow`.
       * - `'any'`: Disables the same-repository and cross-host SCM
       *   restrictions, relying on `backend.reading.allow` and configured SCM
       *   integration credentials to govern access.
       *
       * @defaultValue 'same-repository'
       */
      crossRepositoryAccess?: 'same-repository' | 'same-integration' | 'any';
      /**
       * An allowlist of trusted target hosts and optional literal path prefixes
       * that placeholders may reference across repositories or hosts.
       */
      allow?: Array<{
        /**
         * The host to allow placeholder reads from, being either a full
         * hostname or a leading subdomain wildcard such as `*.example.com`,
         * optionally with a port or port range (for example
         * `gitlab.example.com:8443` or `example.com:8000-9000`). Bare `*`
         * wildcards are not allowed.
         */
        host: string;
        /**
         * An optional list of path prefixes on the matching host. Each entry
         * matches literally (without glob expansion) at a path segment
         * boundary against the canonical URL or repository path. When omitted,
         * all repository paths on the matching host are allowed.
         */
        paths?: string[];
        /**
         * Optional list of entity source location host/path matchers that this
         * rule is scoped to. When omitted, applies to entities from any
         * location.
         */
        sources?: Array<{
          /**
           * The source host to match (full hostname or leading subdomain
           * wildcard, optionally with port or port range).
           */
          host: string;
          /**
           * Optional literal path prefixes on the matching source host.
           */
          paths?: string[];
        }>;
        /**
         * Optional placeholder keys (without the leading `$`, e.g.
         * `["yaml", "json"]`) that this rule applies to. When omitted, applies
         * to all placeholder keys.
         */
        keys?: string[];
      }>;
    };
  };
}
