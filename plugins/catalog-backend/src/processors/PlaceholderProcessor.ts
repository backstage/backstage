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

import { Entity } from '@backstage/catalog-model';
import { JsonValue } from '@backstage/types';
import path from 'node:path';
import {
  getAzureDownloadUrl,
  ScmIntegrationRegistry,
} from '@backstage/integration';
import parseGitUrl from 'git-url-parse';
import yaml from 'yaml';
import { LocationSpec } from '@backstage/plugin-catalog-common';
import {
  CatalogProcessor,
  CatalogProcessorEmit,
  PlaceholderAccessPolicy,
  PlaceholderResolver,
  PlaceholderResolverParams,
  processingResult,
} from '@backstage/plugin-catalog-node';
import { UrlReaderService } from '@backstage/backend-plugin-api';
import {
  canonicalUrlTarget,
  containsDotSegment,
  decodeComponentOrKeep,
  decodePathSegments,
  hasPathTraversal,
} from '../util/canonicalUrl';

/**
 * Policy mode controlling cross-repository placeholder reads.
 * @public
 */
export type PlaceholderCrossRepositoryAccess =
  | 'same-repository'
  | 'same-integration'
  | 'any';

/**
 * Matcher for entity source locations scoped to a {@link PlaceholderAllowRule}.
 * @public
 */
export type PlaceholderAllowSourceRule = {
  host: string;
  paths?: string[];
};

/**
 * An allowlist rule permitting placeholder reads from matching hosts and
 * optional literal path prefixes, optionally scoped by source location and key.
 * @public
 */
export type PlaceholderAllowRule = {
  host: string;
  paths?: string[];
  sources?: PlaceholderAllowSourceRule[];
  keys?: string[];
};

/** @public */
export type PlaceholderProcessorOptions = {
  resolvers: Record<string, PlaceholderResolver>;
  reader: UrlReaderService;
  integrations: ScmIntegrationRegistry;
  crossRepositoryAccess?: PlaceholderCrossRepositoryAccess;
  allow?: PlaceholderAllowRule[];
  accessPolicies?: PlaceholderAccessPolicy[];
};

/**
 * Traverses raw entity JSON looking for occurrences of $-prefixed placeholders
 * that it then fills in with actual data.
 * @public
 */
export class PlaceholderProcessor implements CatalogProcessor {
  private readonly options: PlaceholderProcessorOptions;
  private readonly crossRepositoryAccess: PlaceholderCrossRepositoryAccess;
  private readonly allowMatcher: (options: {
    resolvedUrl: string;
    parsedResolved: URL;
    baseUrl: string;
    parsedBase: URL | undefined;
    key: string;
    integrations: ScmIntegrationRegistry;
  }) => boolean;
  private readonly accessPolicies: PlaceholderAccessPolicy[];

  constructor(options: PlaceholderProcessorOptions) {
    this.options = options;
    const mode = options.crossRepositoryAccess ?? 'same-repository';
    if (
      mode !== 'same-repository' &&
      mode !== 'same-integration' &&
      mode !== 'any'
    ) {
      throw new Error(
        `Invalid placeholder crossRepositoryAccess '${mode}', expected one of: same-repository, same-integration, any`,
      );
    }
    this.crossRepositoryAccess = mode;
    this.allowMatcher = createPlaceholderAllowMatcher(options.allow ?? []);
    this.accessPolicies = options.accessPolicies ?? [];
  }

  getProcessorName(): string {
    return 'PlaceholderProcessor';
  }

  async preProcessEntity(
    entity: Entity,
    location: LocationSpec,
    emit: CatalogProcessorEmit,
  ): Promise<Entity> {
    // The first resolver error, in the order the errors happened. Every level
    // of the traversal waits for all of its children to finish, so that no
    // resolver is still running, and possibly emitting, after processing of
    // the entity has completed. This is the error that then gets reported.
    let firstError: { error: unknown } | undefined;

    const process = async (data: any): Promise<[any, boolean]> => {
      if (!data || !(data instanceof Object)) {
        // Scalars can't have placeholders
        return [data, false];
      }

      if (Array.isArray(data)) {
        // We're an array - process all entries recursively
        const items = await settleAll(data.map(item => process(item)));
        return items.every(([, changed]) => !changed)
          ? [data, false]
          : [items.map(([item]) => item), true];
      }

      const keys = Object.keys(data);
      if (!keys.some(k => k.startsWith('$'))) {
        // We're an object but no placeholders at this level - process all
        // entries recursively
        const entries = await settleAll(
          Object.entries(data).map(([k, v]) =>
            process(v).then(vp => [k, vp] as const),
          ),
        );
        return entries.every(([, [, changed]]) => !changed)
          ? [data, false]
          : [Object.fromEntries(entries.map(([k, [v]]) => [k, v])), true];
      } else if (keys.length !== 1) {
        // This was an object that had more than one key, some of which were
        // dollar prefixed. We only handle the case where there is exactly one
        // such key; anything else is left alone.
        return [data, false];
      }

      const resolverKey = keys[0].substring(1);
      const resolverValue = data[keys[0]];

      const resolver = this.options.resolvers[resolverKey];
      if (!resolver) {
        // If there was no such placeholder resolver, we err on the side of safety
        // and assume that this is something that's best left alone. For example, if
        // the input contains JSONSchema, there may be "$ref": "#/definitions/node"
        // nodes in the document.
        return [data, false];
      }

      const read = async (url: string): Promise<Buffer> => {
        // Reads driven by a placeholder are authorized here so that checks
        // apply to every read that any resolver makes
        await authorizePlaceholderRead({
          resolvedUrl: url,
          location,
          entity,
          key: resolverKey,
          integrations: this.options.integrations,
          crossRepositoryAccess: this.crossRepositoryAccess,
          allowMatcher: this.allowMatcher,
          accessPolicies: this.accessPolicies,
        });
        const response = await this.options.reader.readUrl(url);
        const buffer = await response.buffer();
        return buffer;
      };

      const resolveUrl = (url: string, base: string): string =>
        this.options.integrations.resolveUrl({
          url,
          base,
        });

      try {
        return [
          await resolver({
            key: resolverKey,
            value: resolverValue,
            baseUrl: location.target,
            read,
            resolveUrl,
            emit,
          }),
          true,
        ];
      } catch (error) {
        firstError ??= { error };
        throw error;
      }
    };

    try {
      const [result] = await process(entity);
      return result;
    } catch (error) {
      throw firstError ? firstError.error : error;
    }
  }
}

/**
 * Like Promise.all, but waits for every promise to finish before rejecting.
 */
async function settleAll<T>(promises: Promise<T>[]): Promise<T[]> {
  await Promise.allSettled(promises);
  return Promise.all(promises);
}

/*
 * Resolvers
 */

export async function yamlPlaceholderResolver(
  params: PlaceholderResolverParams,
): Promise<JsonValue> {
  const { content, url } = await readTextLocation(params);

  params.emit(processingResult.refresh(`url:${url}`));

  // YAML merge support enabled by default
  const enableYamlMerge = false;
  const parseOptions = { merge: enableYamlMerge };

  let documents: yaml.Document.Parsed[];
  try {
    documents = yaml.parseAllDocuments(content, parseOptions).filter(d => d);
  } catch (e) {
    throw new Error(
      `Placeholder \$${params.key} failed to parse YAML data at ${params.value}, ${e}`,
    );
  }

  if (documents.length !== 1) {
    throw new Error(
      `Placeholder \$${params.key} expected to find exactly one document of data at ${params.value}, found ${documents.length}`,
    );
  }

  const document = documents[0];

  if (document.errors?.length) {
    throw new Error(
      `Placeholder \$${params.key} found an error in the data at ${params.value}, ${document.errors[0]}`,
    );
  }

  return document.toJSON();
}

export async function jsonPlaceholderResolver(
  params: PlaceholderResolverParams,
): Promise<JsonValue> {
  const { content, url } = await readTextLocation(params);

  params.emit(processingResult.refresh(`url:${url}`));

  try {
    return JSON.parse(content);
  } catch (e) {
    throw new Error(
      `Placeholder \$${params.key} failed to parse JSON data at ${params.value}, ${e}`,
    );
  }
}

export async function textPlaceholderResolver(
  params: PlaceholderResolverParams,
): Promise<JsonValue> {
  const { content, url } = await readTextLocation(params);

  params.emit(processingResult.refresh(`url:${url}`));

  return content;
}

/*
 * Helpers
 */

async function readTextLocation(
  params: PlaceholderResolverParams,
): Promise<{ content: string; url: string }> {
  const newUrl = relativeUrl(params);

  try {
    const data = await params.read(newUrl);
    return { content: data.toString('utf-8'), url: newUrl };
  } catch (e) {
    throw new Error(
      `Placeholder \$${params.key} could not read location ${params.value}, ${e}`,
    );
  }
}

// SCM integration types whose file URLs git-url-parse splits into the
// repository and file path the same way regardless of folder names
const RELIABLE_FILE_MARKER_PROVIDERS = new Set([
  'github',
  'gitlab',
  'bitbucketCloud',
]);

async function authorizePlaceholderRead(options: {
  resolvedUrl: string;
  location: LocationSpec;
  entity: Entity;
  key: string;
  integrations: ScmIntegrationRegistry;
  crossRepositoryAccess: PlaceholderCrossRepositoryAccess;
  allowMatcher: (opts: {
    resolvedUrl: string;
    parsedResolved: URL;
    baseUrl: string;
    parsedBase: URL | undefined;
    key: string;
    integrations: ScmIntegrationRegistry;
  }) => boolean;
  accessPolicies: PlaceholderAccessPolicy[];
}): Promise<void> {
  const {
    resolvedUrl,
    location,
    entity,
    key,
    integrations,
    crossRepositoryAccess,
    allowMatcher,
    accessPolicies,
  } = options;
  const baseUrl = location.target;

  assertSafePlaceholderUrls(resolvedUrl, baseUrl, integrations);

  const parsedResolved = tryParseUrl(resolvedUrl);
  const parsedBase = tryParseUrl(baseUrl);
  const isResolvedHttp =
    parsedResolved?.protocol === 'http:' ||
    parsedResolved?.protocol === 'https:';
  const isBaseHttp =
    parsedBase?.protocol === 'http:' || parsedBase?.protocol === 'https:';

  if (accessPolicies.length > 0) {
    const canonicalResource = canonicalUrlTarget(resolvedUrl) ?? resolvedUrl;
    const canonicalContext = canonicalUrlTarget(baseUrl) ?? baseUrl;

    let allowed = false;
    for (const policy of accessPolicies) {
      const decision = await policy({
        resource: canonicalResource,
        context: canonicalContext,
        location,
        entity,
        key,
      });
      if (decision === 'deny') {
        throw new Error(
          'Placeholder is not authorized to reference this resource',
        );
      }
      if (decision === 'allow') {
        allowed = true;
      }
    }

    if (allowed) {
      if (isResolvedHttp) {
        assertAzureRepositoryAttributedIfAzure(resolvedUrl, integrations);
      }
      return;
    }
  }

  if (
    parsedResolved &&
    isResolvedHttp &&
    allowMatcher({
      resolvedUrl,
      parsedResolved,
      baseUrl,
      parsedBase: isBaseHttp ? parsedBase : undefined,
      key,
      integrations,
    })
  ) {
    return;
  }

  if (crossRepositoryAccess === 'any') {
    if (isResolvedHttp) {
      assertAzureRepositoryAttributedIfAzure(resolvedUrl, integrations);
    }
    return;
  }

  if (
    crossRepositoryAccess === 'same-integration' &&
    parsedResolved &&
    parsedBase &&
    isResolvedHttp &&
    isBaseHttp &&
    parsedResolved.protocol === parsedBase.protocol &&
    parsedResolved.host === parsedBase.host &&
    integrations.byUrl(resolvedUrl)
  ) {
    assertAzureRepositoryAttributedIfAzure(resolvedUrl, integrations);
    return;
  }

  assertSameRepository(resolvedUrl, baseUrl, integrations);
}

function tryParseUrl(value: string): URL | undefined {
  try {
    return new URL(value);
  } catch {
    return undefined;
  }
}

function assertSafePlaceholderUrls(
  resolvedUrl: string,
  baseUrl: string,
  integrations: ScmIntegrationRegistry,
): void {
  for (const candidate of [resolvedUrl, baseUrl]) {
    const parsed = tryParseUrl(candidate);
    if (!parsed) {
      continue;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      continue;
    }

    if (parsed.username || parsed.password) {
      throw new Error('Placeholder URL contains disallowed credentials');
    }

    if (hasPathTraversal(candidate)) {
      throw new Error(
        'Placeholder may only reference files from the same repository as the entity',
      );
    }

    const integration = integrations.byUrl(candidate);
    if (integration?.type === 'azure') {
      continue;
    }

    let gitParsed;
    try {
      gitParsed = parseGitUrl(candidate);
    } catch {
      continue;
    }

    if (
      (Boolean(integration) &&
        (gitParsed.owner?.includes('%') || gitParsed.name?.includes('%'))) ||
      gitParsed.owner?.split('/').includes('..') ||
      gitParsed.name?.split('/').includes('..') ||
      (gitParsed.filepath && containsDotSegment(gitParsed.filepath))
    ) {
      throw new Error(
        'Placeholder may only reference files from the same repository as the entity',
      );
    }
  }
}

function assertAzureRepositoryAttributedIfAzure(
  resolvedUrl: string,
  integrations: ScmIntegrationRegistry,
): void {
  if (integrations.byUrl(resolvedUrl)?.type === 'azure') {
    try {
      azureRepositoryIdentity(resolvedUrl);
    } catch {
      throw new Error(
        'Placeholder may only reference files from the same repository as the entity',
      );
    }
  }
}

function createPlaceholderAllowMatcher(
  rules: PlaceholderAllowRule[],
): (options: {
  resolvedUrl: string;
  parsedResolved: URL;
  baseUrl: string;
  parsedBase: URL | undefined;
  key: string;
  integrations: ScmIntegrationRegistry;
}) => boolean {
  const predicates = rules.map(rule => {
    const checkHost = createHostPredicate(rule.host);
    const checkPaths = createPathsPredicate(rule.paths);
    const allowedKeys = rule.keys?.map(k => {
      if (!k || k.startsWith('$')) {
        throw new Error(
          `Invalid placeholder allow key "${k}": specify placeholder key without leading "$"`,
        );
      }
      return k;
    });
    const sourcePredicates = rule.sources?.map(source => ({
      checkHost: createHostPredicate(source.host),
      checkPaths: createPathsPredicate(source.paths),
    }));

    return (opts: {
      resolvedUrl: string;
      parsedResolved: URL;
      baseUrl: string;
      parsedBase: URL | undefined;
      key: string;
      integrations: ScmIntegrationRegistry;
    }): boolean => {
      if (allowedKeys && !allowedKeys.includes(opts.key)) {
        return false;
      }
      if (!checkHost(opts.parsedResolved)) {
        return false;
      }
      const targetPaths = resolveCanonicalTargetPaths(
        opts.resolvedUrl,
        opts.parsedResolved,
        opts.integrations,
      );
      if (!targetPaths || !checkPaths(targetPaths)) {
        return false;
      }
      if (sourcePredicates) {
        if (!opts.parsedBase) {
          return false;
        }
        const parsedBase = opts.parsedBase;
        const sourcePaths = resolveCanonicalTargetPaths(
          opts.baseUrl,
          parsedBase,
          opts.integrations,
        );
        if (
          !sourcePaths ||
          !sourcePredicates.some(
            s => s.checkHost(parsedBase) && s.checkPaths(sourcePaths),
          )
        ) {
          return false;
        }
      }
      return true;
    };
  });

  return opts => predicates.some(p => p(opts));
}

function resolveCanonicalTargetPaths(
  url: string,
  parsed: URL,
  integrations: ScmIntegrationRegistry,
): string[] | undefined {
  if (integrations.byUrl(url)?.type === 'azure') {
    return getAzureCanonicalPaths(url);
  }
  return [path.posix.normalize(decodePathSegments(parsed.pathname))];
}

function createHostPredicate(host: string): (url: URL) => boolean {
  if (!host || /[\s/?#@]/.test(host)) {
    throw new Error(`Invalid placeholder allow host "${host}"`);
  }

  const parts = host.toLowerCase().split(':');
  if (parts.length > 2 || !parts[0]) {
    throw new Error(`Invalid placeholder allow host "${host}"`);
  }

  const [hostname, port] = parts;
  const checkPort = parsePortPredicate(port);

  if (hostname.includes('*')) {
    if (
      !hostname.startsWith('*.') ||
      hostname.length <= 2 ||
      hostname.slice(2).includes('*') ||
      hostname.slice(2).startsWith('.')
    ) {
      throw new Error(
        `Invalid placeholder allow host "${host}": wildcards are only supported as a single leading subdomain wildcard (e.g. "*.example.com")`,
      );
    }
    const suffix = hostname.slice(1);
    return (url: URL) => url.hostname.endsWith(suffix) && checkPort(url);
  }

  return (url: URL) => url.hostname === hostname && checkPort(url);
}

function parsePortPredicate(port: string | undefined): (url: URL) => boolean {
  if (port !== undefined) {
    const range = parsePortRange(port);
    return (url: URL) => {
      if (url.port) {
        const parsedPort = parseInt(url.port, 10);
        return parsedPort >= range[0] && parsedPort <= range[1];
      }
      if (url.protocol === 'http:') {
        return range[0] <= 80 && range[1] >= 80;
      }
      if (url.protocol === 'https:') {
        return range[0] <= 443 && range[1] >= 443;
      }
      return false;
    };
  }
  return (url: URL) => !url.port;
}

function parsePortRange(port: string): [number, number] {
  if (port.includes('-')) {
    const parts = port.split('-');
    if (
      parts.length !== 2 ||
      !/^\d+$/.test(parts[0]) ||
      !/^\d+$/.test(parts[1])
    ) {
      throw new Error(`Port range is not valid: ${port}`);
    }
    const start = parseInt(parts[0], 10);
    const end = parseInt(parts[1], 10);
    if (start <= 0 || end <= 0 || start > end || end > 65535) {
      throw new Error(`Port range is not valid: [${start}, ${end}]`);
    }
    return [start, end];
  }

  if (!/^\d+$/.test(port)) {
    throw new Error(`Port is not valid: ${port}`);
  }
  const parsedPort = parseInt(port, 10);
  if (parsedPort <= 0 || parsedPort > 65535) {
    throw new Error(`Port is not valid: ${port}`);
  }
  return [parsedPort, parsedPort];
}

function createPathsPredicate(
  paths: string[] | undefined,
): (canonicalPaths: string[]) => boolean {
  if (!paths) {
    return () => true;
  }

  const normalizedPaths = paths.map(allowedPath => {
    if (
      typeof allowedPath !== 'string' ||
      !allowedPath.startsWith('/') ||
      allowedPath.includes('\\') ||
      allowedPath.includes('?') ||
      allowedPath.includes('#') ||
      containsDotSegment(allowedPath)
    ) {
      throw new Error(
        `Invalid placeholder allow path "${allowedPath}": paths must start with "/" and must not contain path traversal segments`,
      );
    }
    return path.posix.normalize(allowedPath);
  });

  return (canonicalPaths: string[]) =>
    canonicalPaths.some(targetPath =>
      normalizedPaths.some(allowedPath => {
        const allowedPathPrefix = allowedPath.endsWith('/')
          ? allowedPath
          : `${allowedPath}/`;
        return (
          targetPath === allowedPath || targetPath.startsWith(allowedPathPrefix)
        );
      }),
    );
}

function getAzureCanonicalPaths(url: string): string[] | undefined {
  let downloadUrl: URL;
  try {
    downloadUrl = new URL(getAzureDownloadUrl(url));
  } catch {
    return undefined;
  }

  for (const scopePath of downloadUrl.searchParams.getAll('scopePath')) {
    if (containsDotSegment(scopePath)) {
      throw new Error(
        'Placeholder may only reference files from the same repository as the entity',
      );
    }
  }

  const rawSegments = downloadUrl.pathname.split('/').filter(Boolean);
  if (
    rawSegments.length === 6 &&
    rawSegments[1] === '_apis' &&
    rawSegments[2] === 'git' &&
    rawSegments[3] === 'repositories' &&
    rawSegments[5] === 'items'
  ) {
    const project = decodeComponentOrKeep(rawSegments[0]);
    const repo = decodeComponentOrKeep(rawSegments[4]);
    if (!isValidAzureSegment(project) || !isValidAzureSegment(repo)) {
      return undefined;
    }
    const repoPath = `/${project}/_git/${repo}`;
    return [repoPath, `${repoPath}/`];
  }

  if (
    rawSegments.length === 7 &&
    rawSegments[2] === '_apis' &&
    rawSegments[3] === 'git' &&
    rawSegments[4] === 'repositories' &&
    rawSegments[6] === 'items'
  ) {
    const owner = decodeComponentOrKeep(rawSegments[0]);
    const project = decodeComponentOrKeep(rawSegments[1]);
    const repo = decodeComponentOrKeep(rawSegments[5]);
    const ownerParts = owner.split('/');
    if (
      ownerParts.length === 0 ||
      ownerParts.some(p => !isValidAzureSegment(p)) ||
      !isValidAzureSegment(project) ||
      !isValidAzureSegment(repo)
    ) {
      return undefined;
    }
    const fullPath = `/${ownerParts.join('/')}/${project}/_git/${repo}`;
    if (project === repo) {
      const shortPath = `/${ownerParts.join('/')}/_git/${repo}`;
      return [fullPath, `${fullPath}/`, shortPath, `${shortPath}/`];
    }
    return [fullPath, `${fullPath}/`];
  }

  return undefined;
}

function isValidAzureSegment(segment: string): boolean {
  return (
    Boolean(segment) &&
    !segment.includes('%') &&
    !segment.includes('/') &&
    !segment.includes('\\') &&
    segment !== '.' &&
    segment !== '..'
  );
}

function assertSameRepository(
  resolvedUrl: string,
  baseUrl: string,
  integrations: ScmIntegrationRegistry,
): void {
  let resolvedHost: string | undefined;
  let baseHost: string | undefined;
  let baseProtocol: string | undefined;
  try {
    resolvedHost = new URL(resolvedUrl).host;
    const parsedBase = new URL(baseUrl);
    baseHost = parsedBase.host;
    baseProtocol = parsedBase.protocol;
  } catch {
    // The git-url-parse based checks below still apply
  }

  // A target that belongs to a configured SCM integration may only be read
  // from a location on the same host. This only needs the hosts, so it runs
  // before the git-url-parse based checks: entities served by other readers
  // — allowlisted plain web hosts, Gerrit, S3 — can otherwise direct
  // credential-bearing reads at any repository on that integration,
  // including when either URL fails to parse
  if (
    resolvedHost &&
    baseHost &&
    integrations.byUrl(resolvedUrl) &&
    resolvedHost !== baseHost
  ) {
    throw new Error(
      `Placeholder may only reference files from the same repository as the entity`,
    );
  }

  // Only web locations name a repository that a target can be compared
  // with. Other location keys, such as the keys that entity providers use
  // for the entities they emit, can parse into a bogus owner and name and
  // are left to the general reading rules, as before
  if (baseProtocol !== 'http:' && baseProtocol !== 'https:') {
    return;
  }

  // Azure DevOps file URLs take several host-specific shapes, and the
  // git-url-parse based checks below only split them into a repository and
  // a file path for the dev.azure.com form. For legacy cloud hosts and
  // Azure DevOps Server hosts no file path parses, which used to skip the
  // comparison for those targets entirely. Targets on a configured Azure
  // DevOps integration are therefore attributed to a repository with the
  // azure URL parsing of the integration package instead, the same parsing
  // that the URL reader bases its fetches on. A URL that cannot be
  // attributed to a repository at all cannot be fetched through that
  // reader either, and counts as a different repository rather than
  // skipping the comparison
  if (integrations.byUrl(resolvedUrl)?.type === 'azure') {
    let sameAzureRepository = false;
    try {
      sameAzureRepository =
        azureRepositoryIdentity(resolvedUrl) ===
        azureRepositoryIdentity(baseUrl);
    } catch {
      // The URL could not be attributed to an Azure DevOps repository
    }
    if (!sameAzureRepository) {
      throw new Error(
        `Placeholder may only reference files from the same repository as the entity`,
      );
    }
    return;
  }

  let resolved;
  let base;
  try {
    resolved = parseGitUrl(resolvedUrl);
    base = parseGitUrl(baseUrl);
  } catch {
    return;
  }

  // A crafted URL can decode path traversal into the parsed owner or name
  // fields, both in the placeholder target itself and in the entity's own
  // location. Those are never legitimate references and are rejected
  // outright, regardless of the parsed file paths. Encoded traversal
  // artifacts (a remaining `%` after decoding, e.g. from double-encoding)
  // are rejected for the same reason: repository identifiers never contain
  // them
  for (const parsed of [resolved, base]) {
    if (
      parsed.owner?.includes('%') ||
      parsed.name?.includes('%') ||
      parsed.owner?.split('/').includes('..') ||
      parsed.name?.split('/').includes('..')
    ) {
      throw new Error(
        `Placeholder may only reference files from the same repository as the entity`,
      );
    }
  }

  // Locations that do not parse into a repository cannot be compared.
  // For providers whose file URLs carry a reliable marker (such as `blob`
  // or `src`), a URL that parses a repository but no file path is a
  // repository root, and is still compared so that it cannot read another
  // repository's contents with the integration credential. For other
  // providers, whether a file path parses depends on the folder names in
  // the URL rather than on the repository, so the comparison is skipped
  // whenever either side lacks a file path, as before
  const hasReliableFileMarkers = RELIABLE_FILE_MARKER_PROVIDERS.has(
    integrations.byUrl(resolvedUrl)?.type ?? '',
  );
  if (
    !resolved.owner ||
    !resolved.name ||
    !base.owner ||
    !base.name ||
    (hasReliableFileMarkers
      ? !resolved.filepath && !base.filepath
      : !resolved.filepath || !base.filepath)
  ) {
    return;
  }

  // Only targets that belong to a configured SCM integration, or that share
  // the host of the entity's own location, are held to the same-repository
  // rule. Plain web URLs are a documented placeholder use and are left to
  // the general reading rules instead
  if (!integrations.byUrl(resolvedUrl) && resolved.resource !== base.resource) {
    return;
  }

  if (
    resolved.resource !== base.resource ||
    resolved.full_name !== base.full_name
  ) {
    throw new Error(
      `Placeholder may only reference files from the same repository as the entity`,
    );
  }
}

function azureRepositoryIdentity(url: string): string {
  const { host, pathname } = new URL(getAzureDownloadUrl(url));
  return `${host}${pathname}`;
}

function relativeUrl({
  key,
  value,
  baseUrl,
  resolveUrl,
}: PlaceholderResolverParams): string {
  if (typeof value !== 'string') {
    throw new Error(
      `Placeholder \$${key} expected a string value parameter, in the form of an absolute URL or a relative path`,
    );
  }

  try {
    const resolved = resolveUrl(value, baseUrl);
    return resolved;
  } catch (e) {
    // The only remaining case that isn't support is a relative file path that should be
    // resolved using a relative file location. Accessing local file paths can lead to
    // path traversal attacks and access to any file on the host system. Implementing this
    // would require additional security measures.
    throw new Error(
      `Placeholder \$${key} could not form a URL out of ${baseUrl} and ${value}, ${e}`,
    );
  }
}
