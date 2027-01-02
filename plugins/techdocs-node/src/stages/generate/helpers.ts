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

import { isChildPath, LoggerService } from '@backstage/backend-plugin-api';
import { ForwardedError, NotAllowedError, toError } from '@backstage/errors';
import { ScmIntegrationRegistry } from '@backstage/integration';
import { SpawnOptionsWithoutStdio, spawn } from 'node:child_process';
import fs from 'fs-extra';
import gitUrlParse from 'git-url-parse';
import * as yaml from 'js-yaml';
import {
  defineMappingTag,
  defineScalarTag,
  defineSequenceTag,
  mapTag,
  YAML11_SCHEMA,
} from 'js-yaml';
import path, { resolve as resolvePath } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { ParsedLocationAnnotation } from '../../helpers';
import { DefaultMkdocsContent } from './types';
import { getFileTreeRecursively } from '../publish/helpers';

/** @alpha */
export type RunCommandOptions = {
  /** command to run */
  command: string;
  /** arguments to pass the command */
  args: string[];
  /** options to pass to spawn */
  options: SpawnOptionsWithoutStdio;
  /** stream to capture stdout and stderr output */
  logStream?: Writable;
};

/**
 * Run a command in a sub-process, normally a shell command.
 * @alpha
 */
export const runCommand = async ({
  command,
  args,
  options,
  logStream = new PassThrough(),
}: RunCommandOptions) => {
  await new Promise<void>((resolve, reject) => {
    const process = spawn(command, args, options);

    process.stdout.on('data', stream => {
      logStream.write(stream);
    });

    process.stderr.on('data', stream => {
      logStream.write(stream);
    });

    process.on('error', error => {
      return reject(error);
    });

    process.on('close', code => {
      if (code !== 0) {
        return reject(`Command ${command} failed, exit code: ${code}`);
      }
      return resolve();
    });
  });
};

/**
 * Return the source url for MkDocs based on the backstage.io/techdocs-ref annotation.
 * Depending on the type of target, it can either return a repo_url, an edit_uri, both, or none.
 *
 * @param parsedLocationAnnotation - Object with location url and type
 * @param scmIntegrations - the scmIntegration to do url transformations
 * @param docsFolder - the configured docs folder in the mkdocs.yml (defaults to 'docs')
 * @returns the settings for the mkdocs.yml
 */
export const getRepoUrlFromLocationAnnotation = (
  parsedLocationAnnotation: ParsedLocationAnnotation,
  scmIntegrations: ScmIntegrationRegistry,
  docsFolder: string = 'docs',
): { repo_url?: string; edit_uri?: string } => {
  const { type: locationType, target } = parsedLocationAnnotation;

  if (locationType === 'url') {
    const integration = scmIntegrations.byUrl(target);

    // We only support it for github, gitlab, bitbucketServer and harness for now as the edit_uri
    // is not properly supported for others yet.
    if (
      integration &&
      ['github', 'gitlab', 'bitbucketServer', 'harness'].includes(
        integration.type,
      )
    ) {
      // handle the case where a user manually writes url:https://github.com/backstage/backstage i.e. without /blob/...
      const { filepathtype } = gitUrlParse(target);
      if (filepathtype === '') {
        return { repo_url: target };
      }

      const sourceFolder = integration.resolveUrl({
        url: `./${docsFolder}`,
        base: target.endsWith('/') ? target : `${target}/`,
      });
      return {
        repo_url: target,
        edit_uri: integration.resolveEditUrl(sourceFolder),
      };
    }
  }

  return {};
};

// Listed exactly rather than by a `pymdownx.` prefix: resolving one of these
// tags imports the module it names, and a prefix would accept any module-level
// attribute of any importable submodule.
const ALLOWED_PYTHON_YAML_TAGS = new Set([
  // Emoji indexes; mkdocs-material moved its own from materialx to
  // material.extensions in 9.4.
  'tag:yaml.org,2002:python/name:pymdownx.emoji.emojione',
  'tag:yaml.org,2002:python/name:pymdownx.emoji.gemoji',
  'tag:yaml.org,2002:python/name:pymdownx.emoji.twemoji',
  'tag:yaml.org,2002:python/name:materialx.emoji.twemoji',
  'tag:yaml.org,2002:python/name:material.extensions.emoji.twemoji',
  // Emoji generators
  'tag:yaml.org,2002:python/name:pymdownx.emoji.to_alt',
  'tag:yaml.org,2002:python/name:pymdownx.emoji.to_png',
  'tag:yaml.org,2002:python/name:pymdownx.emoji.to_png_sprite',
  'tag:yaml.org,2002:python/name:pymdownx.emoji.to_svg',
  'tag:yaml.org,2002:python/name:pymdownx.emoji.to_svg_sprite',
  'tag:yaml.org,2002:python/name:materialx.emoji.to_svg',
  'tag:yaml.org,2002:python/name:material.extensions.emoji.to_svg',
  // Custom fence formats, used for Mermaid diagrams. The mermaid2 ones come
  // from mkdocs-mermaid2, which mkdocs-techdocs-core does not bundle.
  'tag:yaml.org,2002:python/name:pymdownx.superfences.fence_code_format',
  'tag:yaml.org,2002:python/name:pymdownx.superfences.fence_div_format',
  'tag:yaml.org,2002:python/name:mermaid2.fence_mermaid',
  'tag:yaml.org,2002:python/name:mermaid2.fence_mermaid_custom',
  // Slug factory for toc and pymdownx.tabbed
  'tag:yaml.org,2002:python/object/apply:pymdownx.slugs.slugify',
]);

export class UnknownTag {
  public readonly data: any;
  public readonly type?: string;

  constructor(data: any, type?: string) {
    if (
      type?.startsWith('tag:yaml.org,2002:python/') &&
      !ALLOWED_PYTHON_YAML_TAGS.has(type)
    ) {
      throw new Error(`Unsupported Python YAML tag '${type}'`);
    }

    this.data = data;
    this.type = type;
  }
}

/**
 * Preserve YAML merge keys and MkDocs-specific tags while inspecting config.
 *
 * @alpha
 */
export const MKDOCS_SCHEMA = YAML11_SCHEMA.withTags(
  defineScalarTag('', {
    matchByTagPrefix: true,
    resolve: (data, _isExplicit, tagName) => new UnknownTag(data, tagName),
    identify: data =>
      data instanceof UnknownTag && typeof data.data === 'string',
    represent: data => data.data,
    representTagName: data => data.type,
  }),
  defineSequenceTag<UnknownTag>('', {
    matchByTagPrefix: true,
    create: tagName => new UnknownTag([], tagName),
    addItem: (carrier, item) => {
      carrier.data.push(item);
    },
    identify: data => data instanceof UnknownTag && Array.isArray(data.data),
    represent: data => data.data,
    representTagName: data => data.type,
  }),
  defineMappingTag<UnknownTag>('tag:', {
    matchByTagPrefix: true,
    create: tagName => new UnknownTag({}, tagName),
    addPair: (carrier, key, value) => mapTag.addPair(carrier.data, key, value),
    has: (carrier, key) => mapTag.has(carrier.data, key),
    keys: result => mapTag.keys(result.data),
    get: (result, key) => mapTag.get(result.data, key),
    identify: data =>
      data instanceof UnknownTag &&
      typeof data.data === 'object' &&
      data.data !== null &&
      !Array.isArray(data.data),
    represent: data => new Map(Object.entries(data.data)),
    representTagName: data => data.type,
  }),
);

/**
 * Generates a mkdocs.yml configuration file
 *
 * @param inputDir - base dir to where the mkdocs.yml file will be created
 * @param siteOptions - options for the site: `name` property will be used in mkdocs.yml for the
 * required `site_name` property, default value is "Documentation Site"
 */
export const generateMkdocsYml = async (
  inputDir: string,
  siteOptions?: { name?: string },
) => {
  try {
    // TODO(awanlin): Use a provided default mkdocs.yml
    // from config or some specified location. If this is
    // not provided then fall back to generating bare
    // minimum mkdocs.yml file

    const mkdocsYmlPath = path.join(inputDir, 'mkdocs.yml');
    const defaultSiteName = siteOptions?.name ?? 'Documentation Site';
    const defaultMkdocsContent: DefaultMkdocsContent = {
      site_name: defaultSiteName,
      docs_dir: 'docs',
      plugins: ['techdocs-core'],
    };

    await fs.writeFile(
      mkdocsYmlPath,
      yaml.dump(defaultMkdocsContent, { schema: MKDOCS_SCHEMA }),
    );
  } catch (error) {
    throw new ForwardedError('Could not generate mkdocs.yml file', error);
  }
};

/**
 * Finds and loads the contents of an mkdocs.yml, mkdocs.yaml file, a file
 * with a specified name or an ad-hoc created file with minimal config.
 * @public
 *
 * @param inputDir - base dir to be searched for either an mkdocs.yml or mkdocs.yaml file.
 * @param options - name: default mkdocs site_name to be used with a ad hoc file default value is "Documentation Site"
 *                  mkdocsConfigFileName (optional): a non-default file name to be used as the config
 */
export const getMkdocsYml = async (
  inputDir: string,
  options?: { name?: string; mkdocsConfigFileName?: string },
): Promise<{ path: string; content: string; configIsTemporary: boolean }> => {
  let mkdocsYmlPath: string;
  let mkdocsYmlFileString: string;
  try {
    if (options?.mkdocsConfigFileName) {
      mkdocsYmlPath = path.join(inputDir, options.mkdocsConfigFileName);
      if (!(await fs.pathExists(mkdocsYmlPath))) {
        throw new Error(`The specified file ${mkdocsYmlPath} does not exist`);
      }

      mkdocsYmlFileString = await fs.readFile(mkdocsYmlPath, 'utf8');
      return {
        path: mkdocsYmlPath,
        content: mkdocsYmlFileString,
        configIsTemporary: false,
      };
    }

    mkdocsYmlPath = path.join(inputDir, 'mkdocs.yaml');
    if (await fs.pathExists(mkdocsYmlPath)) {
      mkdocsYmlFileString = await fs.readFile(mkdocsYmlPath, 'utf8');
      return {
        path: mkdocsYmlPath,
        content: mkdocsYmlFileString,
        configIsTemporary: false,
      };
    }

    mkdocsYmlPath = path.join(inputDir, 'mkdocs.yml');
    if (await fs.pathExists(mkdocsYmlPath)) {
      mkdocsYmlFileString = await fs.readFile(mkdocsYmlPath, 'utf8');
      return {
        path: mkdocsYmlPath,
        content: mkdocsYmlFileString,
        configIsTemporary: false,
      };
    }

    // No mkdocs file, generate it
    await generateMkdocsYml(inputDir, options);
    mkdocsYmlFileString = await fs.readFile(mkdocsYmlPath, 'utf8');
  } catch (error) {
    throw new ForwardedError(
      'Could not read MkDocs YAML config file mkdocs.yml or mkdocs.yaml or default for validation',
      error,
    );
  }

  return {
    path: mkdocsYmlPath,
    content: mkdocsYmlFileString,
    configIsTemporary: true,
  };
};

/**
 * Allowlist of MkDocs configuration keys supported by TechDocs.
 *
 * @see https://www.mkdocs.org/user-guide/configuration/
 */
export const ALLOWED_MKDOCS_KEYS = new Set([
  // Site information
  'site_name',
  'site_url',
  'site_description',
  'site_author',
  // Repository
  'repo_url',
  'repo_name',
  'edit_uri',
  'edit_uri_template',
  // Build directories
  'docs_dir',
  'site_dir',
  // Documentation layout
  'nav',
  'exclude_docs',
  'draft_docs',
  'not_in_nav',
  // Build settings
  'theme',
  'plugins',
  'markdown_extensions',
  'extra',
  'extra_css',
  // Preview controls
  'use_directory_urls',
  'strict',
  'dev_addr',
  'watch',
  // Metadata
  'copyright',
  'remote_branch',
  'remote_name',
  'validation',
  // Deprecated
  'google_analytics',
]);

/**
 * Normalized extension name -> Denylist of configuration keys that must be stripped from extension
 * configurations nested within `markdown_extensions`.
 */
export const DANGEROUS_EXTENSION_CONFIG_KEYS = new Map<string, string[]>([
  ['plantuml_markdown', ['plantuml_cmd']],
  ['pymdownx.snippets', ['base_path', 'restrict_base_path', 'url_download']],
]);

export const normalizeExtensionName = (extensionName: string) =>
  extensionName.split(':')[0].replaceAll('-', '_');

export const getDangerousKeysByExtensionName = (extensionName: string) => {
  return (
    DANGEROUS_EXTENSION_CONFIG_KEYS.get(
      normalizeExtensionName(extensionName),
    ) ?? []
  );
};

/**
 * Allowlist of theme configuration keys supported by TechDocs.
 *
 * @see https://squidfunk.github.io/mkdocs-material/setup/
 */
export const ALLOWED_THEME_KEYS = new Set([
  'name',
  'font',
  'icon',
  'logo',
  'favicon',
  'language',
  'direction',
  'palette',
  'features',
]);

/**
 * Validating mkdocs config file for incorrect/insecure values
 * Throws on invalid configs
 *
 * @param inputDir - base dir to be used as a docs_dir path validity check
 * @param mkdocsYmlFileString - The string contents of the loaded
 *   mkdocs.yml or equivalent of a docs site
 * @returns the parsed docs_dir or undefined
 * @alpha
 */
export const validateMkdocsYaml = async (
  inputDir: string,
  mkdocsYmlFileString: string,
): Promise<string | undefined> => {
  const mkdocsYml = yaml.load(mkdocsYmlFileString, {
    schema: MKDOCS_SCHEMA,
  });

  if (mkdocsYml === null || typeof mkdocsYml !== 'object') {
    return undefined;
  }

  const parsedMkdocsYml: Record<string, any> = mkdocsYml;

  if (
    parsedMkdocsYml.docs_dir &&
    !isChildPath(inputDir, resolvePath(inputDir, parsedMkdocsYml.docs_dir))
  ) {
    throw new Error(
      `docs_dir configuration value in mkdocs can't be an absolute directory or start with ../ for security reasons.
       Use relative paths instead which are resolved relative to your mkdocs.yml file location.`,
    );
  }
  return parsedMkdocsYml.docs_dir;
};

/**
 * Validates that the input directory doesn't contain symlinks pointing outside
 * of it. This prevents path traversal attacks where malicious symlinks could be
 * used to read arbitrary files from the host filesystem.
 *
 * The whole input directory is checked rather than only the docs directory,
 * because MkDocs extensions can read files from anywhere in the input directory.
 *
 * @param inputDir - The input directory to validate (absolute path)
 * @alpha
 */
export const validateInputDirectory = async (
  inputDir: string,
): Promise<void> => {
  const entries = await fs.readdir(inputDir, {
    recursive: true,
    withFileTypes: true,
  });

  for (const entry of entries) {
    if (!entry.isSymbolicLink()) {
      continue;
    }

    const entryPath = path.join(entry.parentPath, entry.name);
    // isChildPath resolves both paths through realpath, so this also catches
    // relative, chained and dangling links
    if (!isChildPath(inputDir, entryPath)) {
      throw new NotAllowedError(
        `Path ${entryPath} is not allowed to refer to a location outside ${inputDir}`,
      );
    }
  }
};

/**
 * Update docs/index.md file before TechDocs generator uses it to generate docs site,
 * falling back to docs/README.md or README.md in case a default docs/index.md
 * is not provided.
 * @alpha
 */
export const patchIndexPreBuild = async ({
  inputDir,
  logger,
  docsDir = 'docs',
}: {
  inputDir: string;
  logger: LoggerService;
  docsDir?: string;
}) => {
  const docsPath = path.join(inputDir, docsDir);
  const indexMdPath = path.join(docsPath, 'index.md');

  if (await fs.pathExists(indexMdPath)) {
    return;
  }
  logger.warn(`${path.join(docsDir, 'index.md')} not found.`);
  const fallbacks = [
    path.join(docsPath, 'README.md'),
    path.join(docsPath, 'readme.md'),
    path.join(inputDir, 'README.md'),
    path.join(inputDir, 'readme.md'),
  ];

  if (!isChildPath(inputDir, docsPath)) {
    throw new NotAllowedError(
      `Target path ${docsPath} is not allowed to refer to a location outside ${inputDir}`,
    );
  }
  await fs.ensureDir(docsPath);
  for (const filePath of fallbacks) {
    if (!isChildPath(inputDir, filePath)) {
      throw new NotAllowedError(
        `Source path ${filePath} is not allowed to refer to a location outside ${inputDir}`,
      );
    }
    try {
      await fs.copyFile(filePath, indexMdPath);
      return;
    } catch (error) {
      logger.warn(`${path.relative(inputDir, filePath)} not found.`);
    }
  }

  logger.warn(
    `Could not find any techdocs' index file. Please make sure at least one of ${[
      indexMdPath,
      ...fallbacks,
    ].join(' ')} exists.`,
  );
};

/**
 * Create or update the techdocs_metadata.json. Values initialized/updated are:
 * - The build_timestamp (now)
 * - The list of files generated
 *
 * @param techdocsMetadataPath - File path to techdocs_metadata.json
 * @alpha
 */
export const createOrUpdateMetadata = async (
  techdocsMetadataPath: string,
  logger: LoggerService,
  engine?: string,
): Promise<void> => {
  const techdocsMetadataDir = techdocsMetadataPath
    .split(path.sep)
    .slice(0, -1)
    .join(path.sep);
  // check if file exists, create if it does not.
  try {
    await fs.access(techdocsMetadataPath, fs.constants.F_OK);
  } catch (err) {
    // Bootstrap file with empty JSON
    await fs.writeJson(techdocsMetadataPath, JSON.parse('{}'));
  }
  // check if valid Json
  let json;
  try {
    json = await fs.readJson(techdocsMetadataPath);
  } catch (err) {
    const message = `Invalid JSON at ${techdocsMetadataPath} with error ${
      toError(err).message
    }`;
    logger.error(message);
    throw new Error(message);
  }

  json.build_timestamp = Date.now();
  if (engine) {
    json.engine = engine;
  }

  // Get and write generated files to the metadata JSON. Each file string is in
  // a form appropriate for invalidating the associated object from cache.
  try {
    json.files = (await getFileTreeRecursively(techdocsMetadataDir)).map(file =>
      file.replace(`${techdocsMetadataDir}${path.sep}`, ''),
    );
  } catch (err) {
    json.files = [];
    logger.warn(
      `Unable to add files list to metadata: ${toError(err).message}`,
    );
  }

  await fs.writeJson(techdocsMetadataPath, json);
  return;
};

/**
 * Update the techdocs_metadata.json to add etag of the prepared tree (e.g. commit SHA or actual Etag of the resource).
 * This is helpful to check if a TechDocs site in storage has gone outdated, without maintaining an in-memory build info
 * per Backstage instance.
 *
 * @param techdocsMetadataPath - File path to techdocs_metadata.json
 * @param etag - The ETag to use
 * @alpha
 */
export const storeEtagMetadata = async (
  techdocsMetadataPath: string,
  etag: string,
): Promise<void> => {
  const json = await fs.readJson(techdocsMetadataPath);
  json.etag = etag;
  await fs.writeJson(techdocsMetadataPath, json);
};
