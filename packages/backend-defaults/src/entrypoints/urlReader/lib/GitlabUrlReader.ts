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

import {
  UrlReaderService,
  UrlReaderServiceReadTreeOptions,
  UrlReaderServiceReadTreeResponse,
  UrlReaderServiceReadUrlOptions,
  UrlReaderServiceReadUrlResponse,
  UrlReaderServiceSearchOptions,
  UrlReaderServiceSearchResponse,
} from '@backstage/backend-plugin-api';
import { toError, NotFoundError, NotModifiedError } from '@backstage/errors';
import {
  getGitLabFileFetchUrl,
  getGitLabIntegrationRelativePath,
  getGitLabRequestOptions,
  GitLabIntegration,
  ScmIntegrations,
} from '@backstage/integration';
import parseGitUrl from 'git-url-parse';
import { trimEnd } from 'lodash';
import { Minimatch } from 'minimatch';
import { ReadUrlResponseFactory } from './ReadUrlResponseFactory';
import { ReaderFactory, ReadTreeResponseFactory } from './types';

// GitLab URLs with an escaped slash in the ref have an unambiguous segment.
// Leave all other URL forms to git-url-parse for compatibility.
function getEncodedGitLabRef(url: string) {
  const pathname = new URL(url).pathname;
  const marker =
    /\/-\/(?:tree|blob)\//.exec(pathname) ?? /\/(?:tree|blob)\//.exec(pathname);
  if (!marker) {
    return undefined;
  }

  const branchAndPath = pathname.slice(marker.index + marker[0].length);
  const slash = branchAndPath.indexOf('/');
  const encodedRef =
    slash === -1 ? branchAndPath : branchAndPath.slice(0, slash);
  if (!/%2f/i.test(encodedRef)) {
    return undefined;
  }

  return {
    full_name: pathname.slice(1, marker.index),
    ref: decodeURIComponent(encodedRef),
    filepath:
      slash === -1 ? '' : decodeURIComponent(branchAndPath.slice(slash + 1)),
    branchPath: pathname.slice(
      0,
      marker.index + marker[0].length + encodedRef.length,
    ),
  };
}

function parseGitLabUrlWithEncodedRef(url: string) {
  const parsed = parseGitUrl(url);
  const encoded = getEncodedGitLabRef(url);
  return encoded ? { ...parsed, ...encoded } : parsed;
}

/**
 * Implements a {@link @backstage/backend-plugin-api#UrlReaderService} for files on GitLab.
 *
 * @public
 */
export class GitlabUrlReader implements UrlReaderService {
  static factory: ReaderFactory = ({ config, treeResponseFactory }) => {
    const integrations = ScmIntegrations.fromConfig(config);
    return integrations.gitlab.list().map(integration => {
      const reader = new GitlabUrlReader(integration, {
        treeResponseFactory,
      });
      const predicate = (url: URL) => url.host === integration.config.host;
      return { reader, predicate };
    });
  };

  private readonly integration: GitLabIntegration;
  private readonly deps: { treeResponseFactory: ReadTreeResponseFactory };

  constructor(
    integration: GitLabIntegration,
    deps: { treeResponseFactory: ReadTreeResponseFactory },
  ) {
    this.integration = integration;
    this.deps = deps;
  }

  async read(url: string): Promise<Buffer> {
    const response = await this.readUrl(url);
    return response.buffer();
  }

  async readUrl(
    url: string,
    options?: UrlReaderServiceReadUrlOptions,
  ): Promise<UrlReaderServiceReadUrlResponse> {
    const { etag, lastModifiedAfter, signal, token } = options ?? {};
    const isArtifact = url.includes('/-/jobs/artifacts/');
    const builtUrl = await this.getGitlabFetchUrl(url, token);

    let response: Response;
    try {
      response = await this.integration.fetch(builtUrl, {
        headers: {
          ...getGitLabRequestOptions(this.integration.config, token).headers,
          ...(etag && !isArtifact && { 'If-None-Match': etag }),
          ...(lastModifiedAfter &&
            !isArtifact && {
              'If-Modified-Since': lastModifiedAfter.toUTCString(),
            }),
        },
        // TODO(freben): The signal cast is there because pre-3.x versions of
        // node-fetch have a very slightly deviating AbortSignal type signature.
        // The difference does not affect us in practice however. The cast can be
        // removed after we support ESM for CLI dependencies and migrate to
        // version 3 of node-fetch.
        // https://github.com/backstage/backstage/issues/8242
        ...(signal && { signal: signal as any }),
      });
    } catch (e) {
      throw new Error(`Unable to read ${url}, ${e}`);
    }

    if (response.status === 304) {
      throw new NotModifiedError();
    }

    if (response.ok) {
      return ReadUrlResponseFactory.fromResponse(response);
    }

    const message = `${url} could not be read as ${builtUrl}, ${response.status} ${response.statusText}`;
    if (response.status === 404) {
      throw new NotFoundError(message);
    }
    throw new Error(message);
  }

  async readTree(
    url: string,
    options?: UrlReaderServiceReadTreeOptions,
  ): Promise<UrlReaderServiceReadTreeResponse> {
    const { etag, signal, token } = options ?? {};
    const { ref, full_name, filepath } = parseGitLabUrlWithEncodedRef(url);

    const repoFullName = this.validateAndStripGitLabRelativePath(
      `/${full_name}`,
    );

    // Use GitLab API to get the default branch
    // encodeURIComponent is required for GitLab API
    // https://docs.gitlab.com/ee/api/README.html#namespaced-path-encoding
    const projectGitlabResponse = await this.integration.fetch(
      new URL(
        `${this.integration.config.apiBaseUrl}/projects/${encodeURIComponent(
          repoFullName,
        )}`,
      ).toString(),
      getGitLabRequestOptions(this.integration.config, token),
    );
    if (!projectGitlabResponse.ok) {
      const msg = `Failed to read tree from ${url}, ${projectGitlabResponse.status} ${projectGitlabResponse.statusText}`;
      if (projectGitlabResponse.status === 404) {
        throw new NotFoundError(msg);
      }
      throw new Error(msg);
    }
    const projectGitlabResponseJson = await projectGitlabResponse.json();

    // ref is an empty string if no branch is set in provided url to readTree.
    const branch = ref || projectGitlabResponseJson.default_branch;

    // Fetch the latest commit that modifies the filepath in the provided or default branch
    // to compare against the provided sha.
    const commitsReqParams = new URLSearchParams();
    commitsReqParams.set('ref_name', branch);
    if (!!filepath) {
      commitsReqParams.set('path', filepath);
    }
    const commitsGitlabResponse = await this.integration.fetch(
      new URL(
        `${this.integration.config.apiBaseUrl}/projects/${encodeURIComponent(
          repoFullName,
        )}/repository/commits?${commitsReqParams.toString()}`,
      ).toString(),
      {
        ...getGitLabRequestOptions(this.integration.config, token),
        // TODO(freben): The signal cast is there because pre-3.x versions of
        // node-fetch have a very slightly deviating AbortSignal type signature.
        // The difference does not affect us in practice however. The cast can
        // be removed after we support ESM for CLI dependencies and migrate to
        // version 3 of node-fetch.
        // https://github.com/backstage/backstage/issues/8242
        ...(signal && { signal: signal as any }),
      },
    );
    if (!commitsGitlabResponse.ok) {
      const message = `Failed to read tree (branch) from ${url}, ${commitsGitlabResponse.status} ${commitsGitlabResponse.statusText}`;
      if (commitsGitlabResponse.status === 404) {
        throw new NotFoundError(message);
      }
      throw new Error(message);
    }

    const commitSha = (await commitsGitlabResponse.json())[0]?.id ?? '';
    if (etag && etag === commitSha) {
      throw new NotModifiedError();
    }

    const archiveReqParams = new URLSearchParams();
    archiveReqParams.set('sha', branch);
    if (!!filepath) {
      archiveReqParams.set('path', filepath);
    }
    // https://docs.gitlab.com/ee/api/repositories.html#get-file-archive
    const reqUrl = `${
      this.integration.config.apiBaseUrl
    }/projects/${encodeURIComponent(
      repoFullName,
    )}/repository/archive?${archiveReqParams.toString()}`;
    const archiveGitLabResponse = await this.integration.fetch(reqUrl, {
      ...getGitLabRequestOptions(this.integration.config, token),
      // The mode is set to 'same-origin' to overwrite the default 'cors' value.
      // The repository/archive endpoint marks mode='cors' as a "hotlink" which will return 406 - Not Acceptable as a response
      // More info on this issue can be found @ https://github.com/backstage/backstage/issues/34395
      mode: 'same-origin',
      // TODO(freben): The signal cast is there because pre-3.x versions of
      // node-fetch have a very slightly deviating AbortSignal type signature.
      // The difference does not affect us in practice however. The cast can
      // be removed after we support ESM for CLI dependencies and migrate to
      // version 3 of node-fetch.
      // https://github.com/backstage/backstage/issues/8242
      ...(signal && { signal: signal as any }),
    });
    if (!archiveGitLabResponse.ok) {
      const message = `Failed to read tree (archive) from ${url}, ${reqUrl}, ${archiveGitLabResponse.status} ${archiveGitLabResponse.statusText}`;
      if (archiveGitLabResponse.status === 404) {
        throw new NotFoundError(message);
      }
      throw new Error(message);
    }

    return await this.deps.treeResponseFactory.fromTarArchive({
      response: archiveGitLabResponse,
      subpath: filepath,
      etag: commitSha,
      filter: options?.filter,
    });
  }

  async search(
    url: string,
    options?: UrlReaderServiceSearchOptions,
  ): Promise<UrlReaderServiceSearchResponse> {
    const { filepath } = parseGitLabUrlWithEncodedRef(url);

    // If it's a direct URL we use readUrl instead
    if (!filepath?.match(/[*?]/)) {
      try {
        const data = await this.readUrl(url, options);

        return {
          files: [
            {
              url: url,
              content: data.buffer,
              lastModifiedAt: data.lastModifiedAt,
            },
          ],
          etag: data.etag ?? '',
        };
      } catch (e) {
        const error = toError(e);
        if (error.name === 'NotFoundError') {
          return {
            files: [],
            etag: '',
          };
        }
        throw error;
      }
    }

    const staticPart = this.getStaticPart(filepath);
    const matcher = new Minimatch(filepath);
    const encoded = getEncodedGitLabRef(url);
    let treeUrl: string;
    if (encoded) {
      // The filepath has been decoded, so a slash hidden in an encoded path
      // segment can expose dot segments that would change the ref or project.
      // Escape each safe segment before putting it back into a URL pathname.
      const segments = staticPart.split('/');
      if (segments.some(segment => segment === '.' || segment === '..')) {
        throw new Error(`Invalid GitLab search path in ${url}`);
      }
      const resolved = new URL(url);
      resolved.pathname = `${encoded.branchPath}/${segments
        .map(encodeURIComponent)
        .join('/')}`;
      treeUrl = trimEnd(resolved.toString(), '/');
    } else {
      treeUrl = trimEnd(url.replace(filepath, staticPart), '/');
    }
    const pathPrefix = staticPart ? `${staticPart}/` : '';
    const tree = await this.readTree(treeUrl, {
      etag: options?.etag,
      signal: options?.signal,
      filter: path => matcher.match(`${pathPrefix}${path}`),
    });

    const files = await tree.files();
    const hasEncodedRef = Boolean(encoded);
    return {
      etag: tree.etag,
      files: files.map(file => {
        let fileUrl: string;
        if (hasEncodedRef) {
          const resolved = new URL(treeUrl);
          resolved.pathname = `${trimEnd(resolved.pathname, '/')}/${file.path}`;
          fileUrl = resolved.toString();
        } else {
          fileUrl = this.integration.resolveUrl({
            url: `/${pathPrefix}${file.path}`,
            base: url,
          });
        }
        return {
          url: fileUrl,
          content: file.content,
          lastModifiedAt: file.lastModifiedAt,
        };
      }),
    };
  }

  /**
   * This function splits the input globPattern string into segments using the  path separator /. It then iterates over
   * the segments from the end of the array towards the beginning, checking if the concatenated string up to that
   * segment matches the original globPattern using the minimatch function. If a match is found, it continues iterating.
   * If no match is found, it returns the concatenated string up to the current segment, which is the static part of the
   * glob pattern.
   *
   * E.g. `catalog/foo/*.yaml` will return `catalog/foo`.
   *
   * @param globPattern - the glob pattern
   */
  private getStaticPart(globPattern: string) {
    const segments = globPattern.split('/');
    const globIndex = segments.findIndex(segment => segment.match(/[*?]/));
    return globIndex === -1
      ? globPattern
      : segments.slice(0, globIndex).join('/');
  }

  toString() {
    const { host, token } = this.integration.config;
    return `gitlab{host=${host},authed=${Boolean(token)}}`;
  }

  private async getGitlabFetchUrl(
    target: string,
    token?: string,
  ): Promise<string> {
    // If the target is for a job artifact then go down that path
    const targetUrl = new URL(target);
    this.validateAndStripGitLabRelativePath(targetUrl.pathname);
    if (targetUrl.pathname.includes('/-/jobs/artifacts/')) {
      return this.getGitlabArtifactFetchUrl(targetUrl).then(value =>
        value.toString(),
      );
    }
    // Default to the optimized behavior - no API call needed for file URLs
    return getGitLabFileFetchUrl(target, this.integration.config, token);
  }

  // convert urls of the form:
  //    https://example.com/<namespace>/<project>/-/jobs/artifacts/<ref>/raw/<path_to_file>?job=<job_name>
  // to urls of the form:
  //    https://example.com/api/v4/projects/namespace%2Fproject/jobs/artifacts/:ref_name/raw/*artifact_path?job=<job_name>
  private getGitlabArtifactFetchUrl(target: URL): Promise<URL> {
    if (!target.pathname.includes('/-/jobs/artifacts/')) {
      throw new Error('Unable to process url as an GitLab artifact');
    }
    try {
      const [namespaceAndProject, ref] =
        target.pathname.split('/-/jobs/artifacts/');

      const relativePath = getGitLabIntegrationRelativePath(
        this.integration.config,
      );
      const projectPath =
        this.validateAndStripGitLabRelativePath(namespaceAndProject);

      const newUrl = new URL(target);
      newUrl.pathname = `${relativePath}/api/v4/projects/${encodeURIComponent(
        projectPath,
      )}/jobs/artifacts/${ref}`;
      return Promise.resolve(newUrl);
    } catch (e) {
      throw new Error(
        `Unable to translate GitLab artifact URL: ${target}, ${e}`,
      );
    }
  }

  private validateAndStripGitLabRelativePath(pathname: string): string {
    const relativePath = getGitLabIntegrationRelativePath(
      this.integration.config,
    );
    if (!relativePath) {
      return pathname.replace(/^\//, '');
    }

    const relativePathPrefix = `${relativePath}/`;
    if (!pathname.startsWith(relativePathPrefix)) {
      throw new Error(
        `Failed to read GitLab URL from ${pathname}. Url path must start with ${relativePathPrefix}.`,
      );
    }

    return pathname.slice(relativePathPrefix.length);
  }
}
