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
      newUrl.searchParams.set(
        'path',
        // Percent signs that aren't part of a valid escape are left as they are
        updatedPath.replace(/(%[0-9a-f]{2})+/gi, escapes => {
          try {
            return decodeURIComponent(escapes);
          } catch {
            return escapes;
          }
        }),
      );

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
