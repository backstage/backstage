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

import { Config } from '@backstage/config';
import fs from 'fs-extra';
import path from 'node:path';
import {
  ScmIntegrationRegistry,
  ScmIntegrations,
} from '@backstage/integration';
import {
  createOrUpdateMetadata,
  getMkdocsYml,
  patchIndexPreBuild,
  runCommand,
  storeEtagMetadata,
  validateInputDirectory,
  validateMkdocsYaml,
} from './helpers';

import {
  patchMkdocsYmlPreBuild,
  patchMkdocsYmlWithFontDisabled,
  patchMkdocsYmlWithPlugins,
  sanitizeMkdocsYml,
} from './mkdocsPatchers';
import {
  ContainerRunnerPullOptions,
  GeneratorBase,
  GeneratorConfig,
  GeneratorOptions,
  GeneratorRunInType,
  GeneratorRunOptions,
  KubernetesOptions,
} from './types';
import { ForwardedError } from '@backstage/errors';
import { DockerContainerRunner } from './DockerContainerRunner';
import { KubernetesJobRunner } from './KubernetesJobRunner';
import { LoggerService } from '@backstage/backend-plugin-api';
import { TechDocsContainerRunner } from './types';

/**
 * Generates documentation files
 * @public
 */
export class TechdocsGenerator implements GeneratorBase {
  /**
   * The default docker image (and version) used to generate content. Public
   * and static so that techdocs-node consumers can use the same version.
   *
   * See {@link https://hub.docker.com/r/spotify/techdocs/tags} for list of available versions.
   */
  public static readonly defaultDockerImage = 'spotify/techdocs:v1.3.0';
  private readonly logger: LoggerService;
  private readonly containerRunner?: TechDocsContainerRunner;
  private readonly options: GeneratorConfig;
  private readonly scmIntegrations: ScmIntegrationRegistry;

  /**
   * Returns a instance of TechDocs generator
   * @param config - A Backstage configuration
   * @param options - Options to configure the generator
   */
  static fromConfig(config: Config, options: GeneratorOptions) {
    const { containerRunner, logger } = options;
    const scmIntegrations = ScmIntegrations.fromConfig(config);
    return new TechdocsGenerator({
      logger,
      containerRunner,
      config,
      scmIntegrations,
    });
  }

  constructor(options: {
    logger: LoggerService;
    containerRunner?: TechDocsContainerRunner;
    config: Config;
    scmIntegrations: ScmIntegrationRegistry;
  }) {
    this.logger = options.logger;
    this.options = readGeneratorConfig(options.config, options.logger);
    this.containerRunner =
      options.containerRunner ??
      (this.options.runIn === 'kubernetes'
        ? createKubernetesJobRunner(options.config, this.logger)
        : undefined);
    this.scmIntegrations = options.scmIntegrations;
  }

  /** {@inheritDoc GeneratorBase.run} */
  public async run(options: GeneratorRunOptions): Promise<void> {
    const {
      inputDir,
      outputDir,
      parsedLocationAnnotation,
      etag,
      logger: childLogger,
      logStream,
      siteOptions,
      runAsDefaultUser,
    } = options;

    // Do some updates to mkdocs.yml before generating docs e.g. adding repo_url
    const { path: mkdocsYmlPath, content } = await getMkdocsYml(
      inputDir,
      siteOptions,
    );

    // Warn if both config files exist — MkDocs and Backstage resolve them in
    // different order, so a second file would be silently ignored by one side.
    const alternateConfigName =
      path.basename(mkdocsYmlPath) === 'mkdocs.yaml'
        ? 'mkdocs.yml'
        : 'mkdocs.yaml';
    if (await fs.pathExists(path.join(inputDir, alternateConfigName))) {
      childLogger.warn(
        `Both mkdocs.yml and mkdocs.yaml found in ${inputDir}; using ${path.basename(
          mkdocsYmlPath,
        )}. The other file will be ignored.`,
      );
    }

    // validate the docs_dir first
    const docsDir = await validateMkdocsYaml(inputDir, content);

    const defaultPlugins = [...(this.options.defaultPlugins ?? [])];

    // Remove unsupported configuration keys and plugins
    await sanitizeMkdocsYml(
      mkdocsYmlPath,
      childLogger,
      this.options.dangerouslyAllowAdditionalKeys,
      [
        ...(this.options.dangerouslyAllowAdditionalPlugins ?? []),
        ...defaultPlugins,
      ],
      this.options.dangerouslyAllowAdditionalExtensions,
    );

    if (parsedLocationAnnotation) {
      await patchMkdocsYmlPreBuild(
        mkdocsYmlPath,
        childLogger,
        parsedLocationAnnotation,
        this.scmIntegrations,
      );
    }

    if (this.options.legacyCopyReadmeMdToIndexMd) {
      await patchIndexPreBuild({ inputDir, logger: childLogger, docsDir });
    }

    // Validate that no symlinks in the input directory point outside it. MkDocs
    // extensions can access files throughout the input directory, not just docs_dir.
    await validateInputDirectory(inputDir);

    // patch the list of mkdocs plugins
    if (
      !this.options.omitTechdocsCoreMkdocsPlugin &&
      !defaultPlugins.includes('techdocs-core')
    ) {
      defaultPlugins.push('techdocs-core');
    }

    await patchMkdocsYmlWithPlugins(mkdocsYmlPath, childLogger, defaultPlugins);
    if (this.options.disableExternalFonts) {
      await patchMkdocsYmlWithFontDisabled(mkdocsYmlPath, childLogger);
    }

    // Directories to bind on container
    const mountDirs = {
      [inputDir]: '/input',
      [outputDir]: '/output',
    };

    try {
      switch (this.options.runIn) {
        case 'local':
          await runCommand({
            command: 'mkdocs',
            args: [
              'build',
              '-f',
              path.relative(inputDir, mkdocsYmlPath),
              '-d',
              outputDir,
              '-v',
            ],
            options: {
              cwd: inputDir,
            },
            logStream,
          });
          childLogger.info(
            `Successfully generated docs from ${inputDir} into ${outputDir} using local mkdocs`,
          );
          break;
        case 'kubernetes':
        case 'docker': {
          const containerRunner =
            this.containerRunner || new DockerContainerRunner();
          await containerRunner.runContainer({
            imageName:
              this.options.dockerImage ?? TechdocsGenerator.defaultDockerImage,
            args: [
              'build',
              '-f',
              `/input/${path.basename(mkdocsYmlPath)}`,
              '-d',
              '/output',
            ],
            logStream,
            mountDirs,
            workingDir: '/input',
            // Set the home directory inside the container as something that applications can
            // write to, otherwise they will just fail trying to write to /
            envVars: { HOME: '/tmp' },
            pullImage: this.options.pullImage,
            pullOptions: this.options.pullOptions,
            defaultUser: runAsDefaultUser,
          });
          childLogger.info(
            `Successfully generated docs from ${inputDir} into ${outputDir} using techdocs-container`,
          );
          break;
        }
        default:
          throw new Error(
            `Invalid config value "${this.options.runIn}" provided in 'techdocs.generators.techdocs'.`,
          );
      }
    } catch (error) {
      this.logger.debug(
        `Failed to generate docs from ${inputDir} into ${outputDir}`,
      );
      throw new ForwardedError(
        `Failed to generate docs from ${inputDir} into ${outputDir}`,
        error,
      );
    }

    /**
     * Post Generate steps
     */

    // Add build timestamp and files to techdocs_metadata.json
    // Creates techdocs_metadata.json if file does not exist.
    await createOrUpdateMetadata(
      path.join(outputDir, 'techdocs_metadata.json'),
      childLogger,
      'mkdocs',
    );

    // Add etag of the prepared tree to techdocs_metadata.json
    // Assumes that the file already exists.
    if (etag) {
      await storeEtagMetadata(
        path.join(outputDir, 'techdocs_metadata.json'),
        etag,
      );
    }
  }
}

export function readGeneratorConfig(
  config: Config,
  logger: LoggerService,
): GeneratorConfig {
  const legacyGeneratorType = config.getOptionalString(
    'techdocs.generators.techdocs',
  ) as GeneratorRunInType;

  if (legacyGeneratorType) {
    logger.warn(
      `The 'techdocs.generators.techdocs' configuration key is deprecated and will be removed in the future. Please use 'techdocs.generator' instead. ` +
        `See here https://backstage.io/docs/features/techdocs/configuration`,
    );
  }

  const runIn =
    legacyGeneratorType ??
    (config.getOptionalString('techdocs.generator.runIn') as
      | GeneratorRunInType
      | undefined) ??
    'docker';

  return {
    runIn,
    dockerImage: config.getOptionalString('techdocs.generator.dockerImage'),
    pullImage: config.getOptionalBoolean('techdocs.generator.pullImage'),
    pullOptions: config.getOptional<ContainerRunnerPullOptions>(
      'techdocs.generator.pullOptions',
    ),
    kubernetes:
      runIn === 'kubernetes' ? readKubernetesOptions(config) : undefined,
    omitTechdocsCoreMkdocsPlugin: config.getOptionalBoolean(
      'techdocs.generator.mkdocs.omitTechdocsCorePlugin',
    ),
    legacyCopyReadmeMdToIndexMd: config.getOptionalBoolean(
      'techdocs.generator.mkdocs.legacyCopyReadmeMdToIndexMd',
    ),
    defaultPlugins: config.getOptionalStringArray(
      'techdocs.generator.mkdocs.defaultPlugins',
    ),
    dangerouslyAllowAdditionalKeys: config.getOptionalStringArray(
      'techdocs.generator.mkdocs.dangerouslyAllowAdditionalKeys',
    ),
    dangerouslyAllowAdditionalPlugins: config.getOptionalStringArray(
      'techdocs.generator.mkdocs.dangerouslyAllowAdditionalPlugins',
    ),
    dangerouslyAllowAdditionalExtensions: config.getOptionalStringArray(
      'techdocs.generator.mkdocs.dangerouslyAllowAdditionalExtensions',
    ),
    disableExternalFonts: config.getOptionalBoolean(
      'techdocs.generator.mkdocs.disableExternalFonts',
    ),
  };
}

export function createKubernetesJobRunner(
  config: Config,
  logger?: LoggerService,
): TechDocsContainerRunner {
  const kubernetes = readKubernetesOptions(config);
  if (!kubernetes) {
    throw new Error(
      `'techdocs.generator.kubernetes' must be configured when 'techdocs.generator.runIn' is 'kubernetes'`,
    );
  }
  return new KubernetesJobRunner(kubernetes, logger);
}

const NODE_AFFINITIES = ['preferred', 'required', 'none'];

// Backend config isn't validated against its schema at runtime, so check the types here
function readKubernetesOptions(config: Config): KubernetesOptions | undefined {
  const kubernetes = config.getOptionalConfig('techdocs.generator.kubernetes');
  if (!kubernetes) {
    return undefined;
  }
  const nodeAffinity = kubernetes.getOptionalString('nodeAffinity');
  if (nodeAffinity !== undefined && !NODE_AFFINITIES.includes(nodeAffinity)) {
    throw new Error(
      `Invalid config value "${nodeAffinity}" provided in 'techdocs.generator.kubernetes.nodeAffinity', expected one of ${NODE_AFFINITIES.join(
        ', ',
      )}`,
    );
  }
  const resources = kubernetes.getOptionalConfig('resources');
  return {
    namespace: kubernetes.getOptionalString('namespace'),
    volumeClaimName: kubernetes.getString('volumeClaimName'),
    workRoot: kubernetes.getString('workRoot'),
    workingDirectory: config.getString('backend.workingDirectory'),
    nodeName: kubernetes.getOptionalString('nodeName'),
    nodeAffinity: nodeAffinity as KubernetesOptions['nodeAffinity'],
    imagePullSecrets: kubernetes.getOptionalStringArray('imagePullSecrets'),
    activeDeadlineSeconds: kubernetes.getOptionalNumber(
      'activeDeadlineSeconds',
    ),
    ttlSecondsAfterFinished: kubernetes.getOptionalNumber(
      'ttlSecondsAfterFinished',
    ),
    cleanupIntervalSeconds: kubernetes.getOptionalNumber(
      'cleanupIntervalSeconds',
    ),
    allowRunAsRoot: kubernetes.getOptionalBoolean('allowRunAsRoot'),
    resources: resources && {
      requests: readQuantities(resources, 'requests'),
      limits: readQuantities(resources, 'limits'),
    },
  };
}

function readQuantities(
  config: Config,
  key: string,
): Record<string, string> | undefined {
  const quantities = config.getOptionalConfig(key);
  return quantities
    ? Object.fromEntries(
        quantities.keys().map(name => [name, quantities.getString(name)]),
      )
    : undefined;
}
