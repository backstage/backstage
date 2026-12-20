/*
 * Copyright 2023 The Backstage Authors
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

import {
  coreServices,
  createBackendPlugin,
  LoggerService,
  resolvePackagePath,
} from '@backstage/backend-plugin-api';
import { actionsRegistryServiceRef } from '@backstage/backend-plugin-api/alpha';
import { Config } from '@backstage/config';
import {
  DocsBuildStrategy,
  GeneratorBase,
  Generators,
  PreparerBase,
  Preparers,
  Publisher,
  PublisherBase,
  PublisherSettings,
  PublisherType,
  RemoteProtocol,
  SupportedGeneratorKey,
  techdocsBuildsExtensionPoint,
  techdocsGeneratorExtensionPoint,
  techdocsPreparerExtensionPoint,
  techdocsPublisherExtensionPoint,
} from '@backstage/plugin-techdocs-node';
import { resolveLocalPublishDirectory } from '@backstage/plugin-techdocs-node/alpha';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { techdocsPermissions } from '@backstage/plugin-techdocs-common/alpha';
import * as winston from 'winston';
import { createRouter } from './service/router';
import { createTechdocsActions } from './actions';

/**
 * The TechDocs plugin is responsible for serving and building documentation for any entity.
 * @public
 */
export const techdocsPlugin = createBackendPlugin({
  pluginId: 'techdocs',
  register(env) {
    let docsBuildStrategy: DocsBuildStrategy | undefined;
    let buildLogTransport: winston.transport | undefined;
    env.registerExtensionPoint(techdocsBuildsExtensionPoint, {
      setBuildStrategy(buildStrategy: DocsBuildStrategy) {
        if (docsBuildStrategy) {
          throw new Error('DocsBuildStrategy may only be set once');
        }
        docsBuildStrategy = buildStrategy;
      },
      setBuildLogTransport(transport: winston.transport) {
        if (buildLogTransport) {
          throw new Error('BuildLogTransport may only be set once');
        }
        buildLogTransport = transport;
      },
    });

    let customTechdocsGenerator: GeneratorBase | undefined;
    const customGenerators = new Map<SupportedGeneratorKey, GeneratorBase>();
    env.registerExtensionPoint(techdocsGeneratorExtensionPoint, {
      setTechdocsGenerator(generator: GeneratorBase) {
        if (customTechdocsGenerator) {
          throw new Error('TechdocsGenerator may only be set once');
        }
        customTechdocsGenerator = generator;
      },
      registerGenerator(key: SupportedGeneratorKey, generator: GeneratorBase) {
        if (key === 'mkdocs' || key === 'techdocs') {
          throw new Error(
            `Cannot register a generator for the built-in "${key}" engine; use setTechdocsGenerator to replace the default MkDocs generator`,
          );
        }
        if (customGenerators.has(key)) {
          throw new Error(
            `Generator for engine "${key}" is already registered`,
          );
        }
        customGenerators.set(key, generator);
      },
    });

    const customPreparers = new Map<RemoteProtocol, PreparerBase>();
    env.registerExtensionPoint(techdocsPreparerExtensionPoint, {
      registerPreparer(protocol: RemoteProtocol, preparer: PreparerBase) {
        if (customPreparers.has(protocol)) {
          throw new Error(
            `Preparer for protocol ${protocol} is already registered`,
          );
        }
        customPreparers.set(protocol, preparer);
      },
    });

    let customTechdocsPublisher: PublisherBase | undefined;
    const publisherSettings: PublisherSettings = {};
    env.registerExtensionPoint(techdocsPublisherExtensionPoint, {
      registerPublisher(type: PublisherType, publisher: PublisherBase) {
        if (customTechdocsPublisher) {
          throw new Error(`Publisher for type ${type} is already registered`);
        }
        customTechdocsPublisher = publisher;
      },
      registerPublisherSettings<T extends keyof PublisherSettings>(
        publisher: T,
        settings: PublisherSettings[T],
      ) {
        publisherSettings[publisher] = settings;
      },
    });

    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        urlReader: coreServices.urlReader,
        http: coreServices.httpRouter,
        discovery: coreServices.discovery,
        cache: coreServices.cache,
        httpAuth: coreServices.httpAuth,
        auth: coreServices.auth,
        permissions: coreServices.permissions,
        permissionsRegistry: coreServices.permissionsRegistry,
        catalog: catalogServiceRef,
        actionsRegistry: actionsRegistryServiceRef,
      },
      async init({
        config,
        logger,
        urlReader,
        http,
        discovery,
        cache,
        httpAuth,
        auth,
        permissions,
        permissionsRegistry,
        catalog,
        actionsRegistry,
      }) {
        // Preparers are responsible for fetching source files for documentation.
        const preparers = await Preparers.fromConfig(config, {
          reader: urlReader,
          logger: logger,
        });
        for (const [protocol, preparer] of customPreparers.entries()) {
          preparers.register(protocol, preparer);
        }

        // Generators are used for generating documentation sites.
        const generators = await Generators.fromConfig(config, {
          logger: logger,
          customGenerator: customTechdocsGenerator,
        });
        for (const [key, generator] of customGenerators.entries()) {
          generators.register(key, generator);
        }
        const defaultEngine =
          config.getOptionalString('techdocs.generator.defaultEngine') ??
          'mkdocs';
        const registeredEngines = [
          'mkdocs',
          'techdocs',
          ...customGenerators.keys(),
        ];
        if (!registeredEngines.includes(defaultEngine)) {
          logger.warn(
            `techdocs.generator.defaultEngine is set to "${defaultEngine}", but no generator is registered for it. ` +
              `Builds for entities without a backstage.io/techdocs-engine annotation will fail. ` +
              `Install the backend module that provides this engine.`,
          );
        }

        // Publisher is used for
        // 1. Publishing generated files to storage
        // 2. Fetching files from storage and passing them to TechDocs frontend.
        const publisher = await Publisher.fromConfig(config, {
          logger: logger,
          discovery: discovery,
          customPublisher: customTechdocsPublisher,
          publisherSettings: withOwnPublishDirectory(
            config,
            publisherSettings,
            Boolean(customTechdocsPublisher),
            logger,
          ),
        });

        // checks if the publisher is working and logs the result
        await publisher.getReadiness();

        // The `catalog-entity` resource type that `techdocs.entity.read` targets is
        // owned and registered by the catalog, so only the permissions are added here.
        permissionsRegistry.addPermissions(techdocsPermissions);

        http.use(
          await createRouter({
            logger: logger,
            cache,
            docsBuildStrategy,
            buildLogTransport,
            preparers,
            generators,
            publisher,
            config,
            discovery,
            httpAuth,
            auth,
            permissions,
            catalog,
          }),
        );

        http.addAuthPolicy({
          path: '/static',
          allow: 'user-cookie',
        });

        // Register MCP actions for techdocs
        createTechdocsActions({
          actionsRegistry,
          auth,
          discovery,
        });
      },
    });
  },
});

/**
 * Sets the default directory of the local publisher to the `static/docs`
 * directory of this package, unless a module has set one, or the local
 * publisher isn't used or doesn't use the default. The directory is resolved
 * from this module rather than by package name, so that it's also found when
 * the dependencies of the backend aren't hoisted, and it's moved into the
 * project when it's outside of it.
 */
function withOwnPublishDirectory(
  config: Config,
  publisherSettings: PublisherSettings,
  hasCustomPublisher: boolean,
  logger: LoggerService,
): PublisherSettings {
  // Publisher.fromConfig uses the local publisher for every other type,
  // unknown ones included. Keyed by PublisherType, so that a new type fails
  // to compile until it's listed here or is the local one.
  const remoteTypes: Record<Exclude<PublisherType, 'local'>, true> = {
    googleGcs: true,
    awsS3: true,
    azureBlobStorage: true,
    openStackSwift: true,
  };
  const usesDefaultDirectory =
    !hasCustomPublisher &&
    !Object.hasOwn(
      remoteTypes,
      config.getOptionalString('techdocs.publisher.type') ?? 'local',
    ) &&
    !config.has('techdocs.publisher.local.publishDirectory') &&
    !publisherSettings.local?.defaultPublishDirectory;
  if (!usesDefaultDirectory) {
    return publisherSettings;
  }
  return {
    ...publisherSettings,
    local: {
      ...publisherSettings.local,
      defaultPublishDirectory: resolveLocalPublishDirectory(
        resolvePackagePath(import.meta.url, 'static/docs'),
        logger,
      ),
    },
  };
}
