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

import { join, resolve } from 'node:path';
import { OptionValues } from 'commander';
import fs from 'fs-extra';
import JSON5 from 'json5';
import {
  Generators,
  ParsedLocationAnnotation,
  getMkdocsYml,
  preserveTechDocsSources,
  TECHDOCS_SOURCES_DIR,
  TECHDOCS_SOURCES_MANIFEST,
  TECHDOCS_ENGINE_CATALOG_ANNOTATION_KEY,
} from '@backstage/plugin-techdocs-node';
import { ConfigReader } from '@backstage/config';
import { Entity } from '@backstage/catalog-model';
import {
  convertTechDocsRefToLocationAnnotation,
  createLogger,
  getLogStream,
} from '../../lib/utility';
import { computeDirectoryEtag } from '../../lib/etag';
import { getEngineConfig } from '../../lib/engines';
import { resolveEngine } from '../../lib/catalogEntity';

const TECHDOCS_METADATA_FILE = 'techdocs_metadata.json';
const GENERATED_SITE_ETAG_EXCLUDED_FILES = [
  TECHDOCS_METADATA_FILE,
  // The compressed sitemap can include gzip metadata that changes between
  // otherwise identical generated sites; sitemap.xml still captures content.
  'sitemap.xml.gz',
  // mkdocs writes build-date lastmod entries into sitemap.xml, so the hash
  // changes daily even when the documentation content is identical.
  'sitemap.xml',
  // The sources manifest records when it was written, so it differs between
  // otherwise identical runs; the stored source files are still hashed.
  `${TECHDOCS_SOURCES_DIR}/${TECHDOCS_SOURCES_MANIFEST}`,
];

export default async function generate(opts: OptionValues) {
  // Use techdocs-node package to generate docs. Keep consistency between Backstage and CI generating docs.
  // Docs can be prepared using actions/checkout or git clone, or similar paradigms on CI. The TechDocs CI workflow
  // will run on the CI pipeline containing the documentation files.

  const logger = createLogger({ verbose: opts.verbose });
  const sourceDir = resolve(opts.sourceDir);

  const {
    engine,
    source: engineSource,
    entity: catalogEntity,
  } = await resolveEngine(sourceDir, opts.engine, logger);

  const engineConfig = getEngineConfig(engine, engineSource);
  logger.info(`Using engine: ${engine} (binary: ${engineConfig.binary})`);
  const outputDir = resolve(opts.outputDir);
  const omitTechdocsCorePlugin = opts.omitTechdocsCoreMkdocsPlugin;
  const dockerImage = opts.dockerImage;
  const pullImage = opts.pull;
  const legacyCopyReadmeMdToIndexMd = opts.legacyCopyReadmeMdToIndexMd;
  const disableExternalFonts = opts.disableExternalFonts;
  const defaultPlugins = opts.defaultPlugin;
  const dangerouslyAllowAdditionalKeys = opts.dangerouslyAllowAdditionalKeys;
  const dangerouslyAllowAdditionalExtensions =
    opts.dangerouslyAllowAdditionalExtensions;

  logger.info(`Using source dir ${sourceDir}`);
  logger.info(`Will output generated files in ${outputDir}`);

  logger.verbose('Creating output directory if it does not exist.');

  await fs.ensureDir(outputDir);

  const { path: mkdocsYmlPath, configIsTemporary } = await getMkdocsYml(
    sourceDir,
  );

  const config = new ConfigReader({
    techdocs: {
      generator: {
        runIn: opts.docker ? 'docker' : 'local',
        dockerImage,
        pullImage,
        defaultEngine: engine,
        mkdocs: {
          legacyCopyReadmeMdToIndexMd,
          omitTechdocsCorePlugin,
          disableExternalFonts,
          defaultPlugins,
          dangerouslyAllowAdditionalKeys,
          dangerouslyAllowAdditionalExtensions,
        },
      },
    },
  });

  let parsedLocationAnnotation = {} as ParsedLocationAnnotation;
  if (opts.techdocsRef) {
    try {
      parsedLocationAnnotation = convertTechDocsRefToLocationAnnotation(
        opts.techdocsRef,
      );
    } catch (err) {
      logger.error(err.message);
    }
  }

  const hasExplicitEtag = opts.etag !== undefined;
  const etag = hasExplicitEtag ? opts.etag : undefined;

  // Generate docs using @backstage/plugin-techdocs-node
  const generators = await Generators.fromConfig(config, {
    logger,
  });
  // Engines other than MkDocs ship their own generator; register the one for
  // the detected engine so generators.get() below can resolve it.
  if (engineConfig.createGenerator) {
    generators.register(
      engine,
      engineConfig.createGenerator(config, { logger }),
    );
  }

  // Stamp the resolved engine onto the entity so that an explicit --engine
  // flag takes precedence over the catalog annotation in generators.get().
  const baseEntity: Entity = catalogEntity ?? {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { name: 'local' },
  };
  const entity: Entity = {
    ...baseEntity,
    metadata: {
      ...baseEntity.metadata,
      annotations: {
        ...baseEntity.metadata.annotations,
        [TECHDOCS_ENGINE_CATALOG_ANNOTATION_KEY]: engine,
      },
    },
  };
  const generator = generators.get(entity);

  logger.info('Generating documentation...');

  await generator.run({
    inputDir: sourceDir,
    outputDir,
    ...(opts.techdocsRef
      ? {
          parsedLocationAnnotation,
        }
      : {}),
    logger,
    etag,
    logStream: getLogStream(logger),
    siteOptions: { name: opts.siteName },
    runAsDefaultUser: opts.runAsDefaultUser,
  });

  if (opts.includeSources) {
    const layout = await generator.getSourceLayout?.({ inputDir: sourceDir });
    await preserveTechDocsSources({
      inputDir: sourceDir,
      outputDir,
      logger,
      docsDir: layout?.docsDir,
      isDocsExcluded:
        opts.sourceEngineExcludes !== false ? layout?.isExcluded : undefined,
      excludes: opts.sourceExcludes?.length ? opts.sourceExcludes : undefined,
      additionalFiles: opts.sourceAdditionalFiles?.length
        ? opts.sourceAdditionalFiles
        : undefined,
      etag,
    });
  } else {
    // Don't publish sources left in a reused output directory by an earlier
    // run that included them, and drop them from the site's file list.
    await fs.remove(join(outputDir, TECHDOCS_SOURCES_DIR));
    const metadataPath = join(outputDir, TECHDOCS_METADATA_FILE);
    if (await fs.pathExists(metadataPath)) {
      const metadata = JSON5.parse(await fs.readFile(metadataPath, 'utf8'));
      if (Array.isArray(metadata.files)) {
        metadata.files = metadata.files.filter(
          (f: string) => f.split(/[\\/]/)[0] !== TECHDOCS_SOURCES_DIR,
        );
        await fs.writeJson(metadataPath, metadata, { spaces: 2 });
      }
    }
  }

  if (!hasExplicitEtag) {
    const generatedSiteEtag = await computeDirectoryEtag(outputDir, {
      exclude: GENERATED_SITE_ETAG_EXCLUDED_FILES,
    });
    const metadataPath = join(outputDir, TECHDOCS_METADATA_FILE);
    const metadata = JSON5.parse(await fs.readFile(metadataPath, 'utf8'));
    await fs.writeJson(
      metadataPath,
      { ...metadata, etag: generatedSiteEtag },
      { spaces: 2 },
    );
    logger.info(`Computed generated site content hash: ${generatedSiteEtag}`);
  }

  if (configIsTemporary) {
    process.on('exit', async () => {
      fs.rmSync(mkdocsYmlPath, {});
    });
  }

  logger.info('Done!');
}
