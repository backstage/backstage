/*
 * Copyright 2026 The Backstage Authors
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

import type { Config } from '@backstage/config';
import type { LoggerService } from '@backstage/backend-plugin-api';
import type { AwsCredentialProvider } from '@backstage/integration-aws-node';
import { AwsSigv4Signer } from '@opensearch-project/opensearch/aws';
import { RequestSigner } from 'aws4';
import { createOpenSearchAuthTransport } from './engines/OpenSearchAuthTransport';
import type { OpenSearchClientOptions } from './engines/OpenSearchClientOptions';
import type { OpenSearchAuthProvider } from './auth';

/**
 * Context given to a provider when it creates client options.
 */
export interface OpenSearchProviderContext {
  /** The `search.opensearch` configuration. */
  config: Config;
  /** Logger scoped to the search module. */
  logger: LoggerService;
  /** AWS credentials for the configured account, when available. */
  credentialProvider?: AwsCredentialProvider;
  /** Custom authentication provider, when one has been registered. */
  authProvider?: OpenSearchAuthProvider;
}

/**
 * Supplies the connection and authentication settings for an OpenSearch
 * client.
 */
export interface OpenSearchProvider {
  /** The id used by `search.opensearch.provider` to select this provider. */
  readonly id: string;
  /** Creates the options passed to the OpenSearch client constructor. */
  createClientOptions(
    context: OpenSearchProviderContext,
  ): Promise<OpenSearchClientOptions>;
}

/**
 * Resolves the AWS service used for SigV4 signing. An explicit configuration
 * overrides the service inferred from the node URL by `aws4`.
 */
export function resolveAwsService(config: Config, node: string): 'es' | 'aoss' {
  const requestSigner = new RequestSigner(node);
  const service = config.getOptionalString('service') ?? requestSigner.service;
  if (service !== 'es' && service !== 'aoss') {
    throw new Error(`Unrecognized service type: ${service}`);
  }
  return service;
}

function readNode(config: Config): string | string[] {
  const node = config.get('node');
  if (
    typeof node === 'string' ||
    (Array.isArray(node) && node.every(item => typeof item === 'string'))
  ) {
    return node as string | string[];
  }
  throw new Error(
    'Invalid OpenSearch configuration: node must be a URL or a list of URLs',
  );
}

/**
 * Provider for self-hosted OpenSearch clusters.
 *
 * Supports basic authentication and custom authentication headers supplied
 * through the auth extension point.
 */
export const defaultOpenSearchProvider: OpenSearchProvider = {
  id: 'default',
  async createClientOptions({ config, authProvider }) {
    const authConfig = authProvider
      ? undefined
      : config.getOptionalConfig('auth');
    const basicAuth = authConfig
      ? {
          username: authConfig.getString('username'),
          password: authConfig.getString('password'),
        }
      : undefined;

    return {
      node: readNode(config),
      ...(basicAuth ? { auth: basicAuth } : {}),
      ...(authProvider
        ? { Transport: createOpenSearchAuthTransport(authProvider) }
        : {}),
    };
  },
};

/**
 * Provider for Amazon OpenSearch Service and Serverless, using AWS SigV4
 * request signing with the default AWS credentials chain.
 */
export const awsOpenSearchProvider: OpenSearchProvider = {
  id: 'aws',
  async createClientOptions({ config, credentialProvider, authProvider }) {
    if (authProvider) {
      throw new Error(
        'Custom auth provider is not supported with the AWS OpenSearch provider. AWS uses SigV4 signing.',
      );
    }
    if (!credentialProvider) {
      throw new Error(
        'No AWS credentials configured for the AWS OpenSearch provider',
      );
    }

    const node = readNode(config);
    if (typeof node !== 'string') {
      throw new Error(
        'Invalid OpenSearch configuration: the AWS provider requires a single node URL',
      );
    }

    let nodeUrl: URL;
    try {
      nodeUrl = new URL(node);
    } catch {
      throw new Error(
        'Invalid OpenSearch configuration: node must be a valid URL',
      );
    }
    if (nodeUrl.protocol !== 'https:') {
      throw new Error(
        'Invalid OpenSearch configuration: the AWS provider requires an HTTPS node URL to protect SigV4 credentials',
      );
    }

    const service = resolveAwsService(config, node);
    const requestSigner = new RequestSigner(node);

    return {
      node,
      // Record the resolved service so the engine applies the same value when
      // deciding whether a completion refresh is supported.
      service,
      ...AwsSigv4Signer({
        region: config.getOptionalString('region') ?? requestSigner.region,
        service,
        getCredentials: async () => credentialProvider.sdkCredentialProvider(),
      }),
    };
  },
};
