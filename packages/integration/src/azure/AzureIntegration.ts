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

import { basicIntegrations, isValidUrl } from '../helpers';
import { ScmIntegration, ScmIntegrationsFactory } from '../types';
import { AzureUrl } from './AzureUrl';
import { AzureIntegrationConfig, readAzureIntegrationConfigs } from './config';

// Matches the escape sequences of a single UTF-8 character, 1 to 4 bytes long
const ESCAPED_CHARACTER =
  /%[0-7][0-9a-f]|%[cd][0-9a-f]%[89ab][0-9a-f]|%e[0-9a-f](?:%[89ab][0-9a-f]){2}|%f[0-9a-f](?:%[89ab][0-9a-f]){3}/gi;

// Decodes one character at a time, so that an escape that isn't valid UTF-8 is
// kept as it is without affecting the ones next to it
function decodePath(path: string): string {
  return path.replace(ESCAPED_CHARACTER, escaped => {
    try {
      return decodeURIComponent(escaped);
    } catch {
      return escaped;
    }
  });
}

/**
 * Microsoft Azure based integration. Repository file URLs resolve directly to
 * the Azure DevOps edit view.
 *
 * @public
 */
export class AzureIntegration implements ScmIntegration {
  static factory: ScmIntegrationsFactory<AzureIntegration> = ({ config }) => {
    const configs = readAzureIntegrationConfigs(
      config.getOptionalConfigArray('integrations.azure') ?? [],
    );

    return basicIntegrations(
      configs.map(c => new AzureIntegration(c)),
      i => i.config.host,
    );
  };

  constructor(private readonly integrationConfig: AzureIntegrationConfig) {}

  get type(): string {
    return 'azure';
  }

  get title(): string {
    return this.integrationConfig.host;
  }

  get config(): AzureIntegrationConfig {
    return this.integrationConfig;
  }

  /*
   * Azure repo URLs on the form with a `path` query param are treated specially.
   *
   * Example base URL: https://dev.azure.com/organization/project/_git/repository?path=%2Fcatalog-info.yaml
   */
  resolveUrl(options: {
    url: string;
    base: string;
    lineNumber?: number;
  }): string {
    const { url, base } = options;

    // If we can parse the url, it is absolute - then return it verbatim
    if (isValidUrl(url)) {
      return url;
    }

    try {
      const azureUrl = AzureUrl.fromRepoUrl(base);
      const newUrl = new URL(base);

      // We lean on the URL path resolution logic to resolve the path param. The
      // param holds a plain path, so it has to be encoded before it can be used
      // as a URL path, and the resolved path has to be decoded again
      const basePath = (azureUrl.getPath() ?? '')
        .split('/')
        .map(encodeURIComponent)
        .join('/');
      const mockBaseUrl = new URL(`https://a.com${basePath}`);
      const updatedPath = new URL(url, mockBaseUrl).pathname;
      newUrl.searchParams.set('path', decodePath(updatedPath));

      if (options.lineNumber) {
        newUrl.searchParams.set('line', String(options.lineNumber));
        newUrl.searchParams.set('lineEnd', String(options.lineNumber + 1));
        newUrl.searchParams.set('lineStartColumn', '1');
        newUrl.searchParams.set('lineEndColumn', '1');
      }

      return newUrl.toString();
    } catch {
      // If not an actual file path within a repo, treat the URL as raw
      return new URL(url, base).toString();
    }
  }

  resolveEditUrl(url: string): string {
    try {
      const path = AzureUrl.fromRepoUrl(url).getPath();
      if (!path || path === '/') {
        return url;
      }

      const editUrl = new URL(url);
      editUrl.searchParams.set('_a', 'edit');
      return editUrl.toString();
    } catch {
      return url;
    }
  }
}
