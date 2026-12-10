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

import { ContainerRunnerPullOptions } from '@backstage/plugin-techdocs-node';

export interface Config {
  /**
   * Configuration options for the techdocs-backend plugin
   * @see http://backstage.io/docs/features/techdocs/configuration
   */
  techdocs?: {
    /**
     * Documentation building process depends on the builder attr
     * @visibility frontend
     */
    builder?: 'local' | 'external';

    /**
     * Techdocs generator information
     */
    generator?: {
      /**
       * Where to run the techdocs (mkdocs) generator
       */
      runIn: 'local' | 'docker';

      /**
       * Override the default techdocs docker image
       */
      dockerImage?: string;

      /**
       * Pull the latest docker image
       */
      pullImage?: boolean;

      /**
       * Credentials for private registries
       * @visibility secret
       */
      pullOptions?: ContainerRunnerPullOptions;

      /**
       * Defines the default document generation engine behind TechDocs, used
       * for entities without a backstage.io/techdocs-engine annotation.
       * Must match a registered generator. Defaults to "mkdocs".
       */
      defaultEngine?: string;

      /**
       * Preserve source Markdown files alongside the generated HTML output.
       * When enabled, source files are stored under a `_sources/` directory
       * in TechDocs storage and served through the existing static docs API.
       */
      preserveSources?: {
        /**
         * Controls which entities get their sources stored. Defaults to
         * "disabled".
         *
         * - "disabled": never store sources, regardless of entity annotations.
         * - "allowed": store sources only for entities that opt in with the
         *   `backstage.io/techdocs-source-storage: enabled` annotation.
         * - "enabled": store sources for all entities, except those that opt
         *   out with the `backstage.io/techdocs-source-storage: disabled`
         *   annotation.
         */
        mode?: 'disabled' | 'allowed' | 'enabled';

        /**
         * Glob patterns for files to exclude from source storage, matched
         * against paths relative to the documentation root, the directory
         * that the `backstage.io/techdocs-ref` annotation points to.
         * Patterns without a slash match a file or directory name at any
         * depth (e.g. "*.png" or "build"), and a leading slash anchors a
         * pattern to the documentation root (e.g. "/README.md"). These are
         * added to the built-in excludes.
         */
        excludes?: string[];

        /**
         * Files, relative to the documentation root, to store alongside the
         * docs directory. Files keep their relative path. Defaults to
         * README.md. Setting this replaces the default list.
         */
        additionalFiles?: string[];

        /**
         * Leave out the files that the documentation engine leaves out of
         * the generated site, for example pages matched by `exclude_docs` in
         * mkdocs.yml for the MkDocs and Zensical engines. Defaults to true.
         * Set to false to store them anyway. Engines that don't report their
         * exclusions are not affected.
         */
        engineExcludes?: boolean;
      };

      /**
       * Override behavior for mkdocs.yml-based builds. Unless noted otherwise,
       * these settings apply to the MkDocs engine only.
       */
      mkdocs?: {
        /**
         * (Optional and not recommended) Configures the techdocs generator to
         * attempt to ensure an index.md exists falling back to using <docs-dir>/README.md
         * or README.md in case a default <docs-dir>/index.md is not provided.
         * Note that https://www.mkdocs.org/user-guide/configuration/#edit_uri behavior
         * will be broken in these scenarios.
         *
         * Also applies to the Zensical engine.
         */
        legacyCopyReadmeMdToIndexMd?: boolean;

        /**
         * List of mkdocs plugins which should be added as default to all mkdocs.yml files.
         */
        defaultPlugins?: string[];

        /**
         * List of additional MkDocs configuration keys to allow beyond
         * the default safe allowlist. This can introduce security vulnerabilities.
         *
         * WARNING: Some MkDocs configuration keys can execute arbitrary code. For example, the
         * 'hooks' key allows running arbitrary Python code during documentation generation.
         * Only use this in trusted environments where all mkdocs.yml files are audited.
         *
         * Also applies to the Zensical engine, which reads the same mkdocs.yml, so
         * this configuration will affect both.
         *
         * @see https://www.mkdocs.org/user-guide/configuration/#hooks
         */
        dangerouslyAllowAdditionalKeys?: string[];

        /**
         * List of additional MkDocs plugins to allow beyond the default set.
         * Plugins not in this list or the default set will be removed from
         * mkdocs.yml before documentation generation.
         *
         * WARNING: Some MkDocs plugins can make outbound HTTP requests or execute
         * arbitrary code during documentation generation. Only allow plugins that
         * have been audited for use in your environment, including the configuration
         * options that documentation authors can supply.
         *
         * Also applies to the Zensical engine, which reads the same mkdocs.yml, so
         * this configuration will affect both.
         */
        dangerouslyAllowAdditionalPlugins?: string[];

        /**
         * List of additional MkDocs markdown extensions to allow beyond the
         * default set. Extensions not in this list or the default set will
         * be removed from mkdocs.yml before documentation generation.
         *
         * WARNING: Some markdown extensions execute code or load files from
         * the documentation input directory during documentation generation.
         * Only allow extensions that have been audited for use in your
         * environment, including the configuration options that documentation
         * authors can supply.
         *
         * Also applies to the Zensical engine, which reads the same mkdocs.yml,
         * so this configuration will affect both.
         */
        dangerouslyAllowAdditionalExtensions?: string[];

        /**
         * Disable external fonts for all TechDocs sites.
         * If not set, the default value is false.
         * If set to true, the external font will be disabled for all TechDocs sites.
         * If set to false, the external font will be enabled for all TechDocs sites.
         */
        disableExternalFonts?: boolean;
      };
    };

    /**
     * Techdocs publisher information
     */
    publisher?:
      | {
          type: 'local';

          /**
           *  Optional when 'type' is set to local
           */
          local?: {
            /**
             * (Optional) Directory to store generated static files.
             */
            publishDirectory?: string;
          };
        }
      | {
          type: 'awsS3';

          /**
           * Required when 'type' is set to awsS3
           */
          awsS3?: {
            /**
             * (Optional) The AWS account ID where the storage bucket is located.
             * Credentials for the account ID will be sourced from the 'aws' app config section.
             * See the
             * [integration-aws-node package](https://github.com/backstage/backstage/blob/master/packages/integration-aws-node/README.md)
             * for details on how to configure the credentials in the app config.
             * If account ID is not set and no credentials are set, environment variables or aws config file will be used to authenticate.
             * @see https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/loading-node-credentials-environment.html
             * @see https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/loading-node-credentials-shared.html
             */
            accountId?: string;
            /**
             * (Optional) Credentials used to access a storage bucket.
             * This section is now deprecated. Configuring the account ID is now preferred, with credentials in the 'aws'
             * app config section.
             * If not set and no account ID is set, environment variables or aws config file will be used to authenticate.
             * @see https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/loading-node-credentials-environment.html
             * @see https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/loading-node-credentials-shared.html
             * @visibility secret
             */
            credentials?: {
              /**
               * User access key id
               * @visibility secret
               */
              accessKeyId?: string;
              /**
               * User secret access key
               * @visibility secret
               */
              secretAccessKey?: string;
              /**
               * ARN of role to be assumed
               */
              roleArn?: string;
            };
            /**
             * (Required) Cloud Storage Bucket Name
             */
            bucketName: string;
            /**
             * (Optional) Location in storage bucket to save files
             * If not set, the default location will be the root of the storage bucket
             */
            bucketRootPath?: string;
            /**
             * (Optional) AWS Region.
             * If not set, AWS_REGION environment variable or aws config file will be used.
             * @see https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-region.html
             */
            region?: string;
            /**
             * (Optional) AWS Endpoint.
             * The endpoint URI to send requests to. The default endpoint is built from the configured region.
             * @see https://docs.aws.amazon.com/AWSJavaScriptSDK/latest/AWS/S3.html#constructor-property
             */
            endpoint?: string;
            /**
             * (Optional) Whether to use path style URLs when communicating with S3.
             * Defaults to false.
             * This allows providers like LocalStack, Minio and Wasabi (and possibly others) to be used to host tech docs.
             */
            s3ForcePathStyle?: boolean;

            /**
             * (Optional) AWS Server Side Encryption
             * Defaults to undefined.
             * If not set, encrypted buckets will fail to publish.
             * https://docs.aws.amazon.com/AmazonS3/latest/userguide/specifying-s3-encryption.html
             */
            sse?: 'aws:kms' | 'AES256';
          };
        }
      | {
          type: 'openStackSwift';

          /**
           * Required when 'type' is set to openStackSwift
           */
          openStackSwift?: {
            /**
             * (Required) Credentials used to access a storage bucket.
             * @see https://docs.openstack.org/api-ref/identity/v3/?expanded=password-authentication-with-unscoped-authorization-detail#password-authentication-with-unscoped-authorization
             * @visibility secret
             */
            credentials: {
              /**
               * (Required) Application Credential ID
               * @visibility secret
               */
              id: string;
              /**
               * (Required) Application Credential Secret
               * @visibility secret
               */
              secret: string; // required
            };
            /**
             * (Required) Cloud Storage Container Name
             */
            containerName: string;
            /**
             * (Required) Auth url sometimes OpenStack uses different port check your OpenStack apis.
             */
            authUrl: string;
            /**
             * (Required) Swift URL
             */
            swiftUrl: string;
          };
        }
      | {
          type: 'azureBlobStorage';

          /**
           * Required when 'type' is set to azureBlobStorage
           */
          azureBlobStorage?: {
            /**
             * (Optional) Connection string of the storage container.
             * @visibility secret
             */
            connectionString?: string;
            /**
             * (Optional) Credentials used to access a storage container.
             * @visibility secret
             */
            credentials?: {
              /**
               * Account access name
               * @visibility secret
               */
              accountName: string;
              /**
               * (Optional) Account secret primary key
               * If not set, environment variables will be used to authenticate.
               * @see https://docs.microsoft.com/en-us/azure/storage/common/storage-auth?toc=/azure/storage/blobs/toc.json
               * @visibility secret
               */
              accountKey?: string;
            };
            /**
             * (Required) Cloud Storage Container Name
             */
            containerName: string;
          };
        }
      | {
          type: 'googleGcs';

          /**
           * Required when 'type' is set to googleGcs
           */
          googleGcs?: {
            /**
             * (Required) Cloud Storage Bucket Name
             */
            bucketName: string;
            /**
             * (Optional) API key used to write to a storage bucket.
             * If not set, environment variables will be used to authenticate.
             * @see  https://cloud.google.com/docs/authentication/production
             * @visibility secret
             */
            credentials?: string;
            /**
             * (Optional) GCP project ID that contains the bucket. Should be
             * set if credentials is not set, or if the service account in
             * the credentials belongs to a different project to the bucket.
             */
            projectId?: string;
            /**
             * (Optional) Location in storage bucket to save files
             * If not set, the default location will be the root of the storage bucket
             */
            bucketRootPath?: string;
          };
        };

    /**
     * @example http://localhost:7007/api/techdocs
     * Techdocs cache information
     */
    cache?: {
      /**
       * The cache time-to-live for TechDocs sites, in milliseconds for a number or a human duration. Set this
       * to a non-zero value to cache TechDocs sites and assets as they are
       * read from storage.
       *
       * Note: you must also configure `backend.cache` appropriately as well,
       * and to pass a PluginCacheManager instance to TechDocs Backend's
       * createRouter method in your backend.
       */
      ttl: number | HumanDuration | string;

      /**
       * The time (in milliseconds for a number or a human duration) that the TechDocs backend will wait for
       * a cache service to respond before continuing on as though the cached
       * object was not found (e.g. when the cache sercice is unavailable).
       *
       * Defaults to 1000 milliseconds.
       */
      readTimeout?: number | HumanDuration | string;
    };

    /**
     * (Optional and not recommended) Prior to version [0.x.y] of TechDocs, docs
     * sites could only be accessed over paths with case-sensitive entity triplets
     * e.g. (namespace/Kind/name). If you are upgrading from an older version of
     * TechDocs and are unable to perform the necessary migration of files in your
     * external storage, you can set this value to `true` to temporarily revert to
     * the old, case-sensitive entity triplet behavior.
     */
    legacyUseCaseSensitiveTripletPaths?: boolean;

    /**
     * (Experimental) Opt in to authorizing documentation access with the
     * dedicated `techdocs.entity.read` permission in addition to the catalog's
     * `catalog.entity.read` permission.
     *
     * When enabled, documentation content requires both permissions, allowing
     * documentation to be restricted further for users who can see the entity
     * in the catalog. TechDocs search results are filtered by
     * `techdocs.entity.read` instead of `catalog.entity.read`. Make sure your
     * permission policy handles `techdocs.entity.read` before enabling this,
     * otherwise access falls back to whatever your policy returns by default.
     *
     * Defaults to `false`. This flag will be removed once the behavior becomes
     * the default.
     */
    experimentalTechdocsPermissions?: boolean;
  };
}
