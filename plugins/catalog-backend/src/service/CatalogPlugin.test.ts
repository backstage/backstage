/*
 * Copyright 2022 The Backstage Authors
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
import request from 'supertest';
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { catalogPlugin } from './CatalogPlugin';
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { createCatalogPermissionRule } from '../permissions';
import {
  catalogAnalysisExtensionPoint,
  catalogProcessingExtensionPoint,
} from '@backstage/plugin-catalog-node';
import { AuthorizeResult } from '@backstage/plugin-permission-common';

describe('catalogPlugin', () => {
  it('applies permissions to a custom location analyzer', async () => {
    const customLocationAnalyzer = {
      analyzeLocation: jest.fn().mockResolvedValue({
        existingEntityFiles: [],
        generateEntities: [],
      }),
    };
    const { server } = await startTestBackend({
      features: [
        mockServices.permissions.factory({
          result: AuthorizeResult.DENY,
        }),
        catalogPlugin,
        createBackendModule({
          pluginId: 'catalog',
          moduleId: 'custom-location-analyzer',
          register(reg) {
            reg.registerInit({
              deps: {
                analysis: catalogAnalysisExtensionPoint,
              },
              async init({ analysis }) {
                analysis.setLocationAnalyzer(customLocationAnalyzer);
              },
            });
          },
        }),
      ],
    });

    const response = await request(server)
      .post('/api/catalog/analyze-location')
      .send({
        location: {
          type: 'url',
          target: 'https://example.com/catalog-info.yaml',
        },
      });

    expect(response.status).toBe(403);
    expect(customLocationAnalyzer.analyzeLocation).not.toHaveBeenCalled();
  });

  it('should register permissions and support custom permission rules', async () => {
    const { server } = await startTestBackend({
      features: [
        catalogPlugin,
        createBackendModule({
          pluginId: 'catalog',
          moduleId: 'custom-rules',
          register(reg) {
            reg.registerInit({
              deps: {
                permissionsRegistry: coreServices.permissionsRegistry,
              },
              async init({ permissionsRegistry }) {
                permissionsRegistry.addPermissionRules([
                  createCatalogPermissionRule({
                    name: 'test',
                    resourceType: 'catalog-entity',
                    description: 'Test permission rule',
                    apply() {
                      return true;
                    },
                    toQuery() {
                      return { key: 'test' };
                    },
                  }),
                ]);
              },
            });
          },
        }),
      ],
    });

    const res = await request(server).get(
      '/api/catalog/.well-known/backstage/permissions/metadata',
    );

    expect(res.status).toBe(200);
    expect(res.body.permissions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'catalog.ingestion.read' }),
        expect.objectContaining({ name: 'catalog.ingestion.manage' }),
      ]),
    );
    expect(res.body.rules).toContainEqual({
      name: 'test',
      resourceType: 'catalog-entity',
      paramsSchema: expect.any(Object),
      description: 'Test permission rule',
    });

    // For some reason the test running breaks if this test exits too soon.
    // This is an ugly workaround for now since it is blocking the 1.41 release.
    await new Promise(resolve => setTimeout(resolve, 1000));
  });

  function createDryRunUrlReader(
    descriptors: Record<string, string>,
    placeholderPayloads: Record<string, string> = {},
  ) {
    return mockServices.urlReader.mock({
      search: jest.fn(async url => {
        const yaml = descriptors[url];
        if (yaml !== undefined) {
          return {
            files: [
              {
                url,
                content: async () => Buffer.from(yaml, 'utf-8'),
              },
            ],
            etag: 'etag-1',
          };
        }
        throw new Error(`Unexpected search URL: ${url}`);
      }),
      readUrl: jest.fn(async url => {
        const payload = placeholderPayloads[url];
        if (payload !== undefined) {
          return {
            buffer: async () => Buffer.from(payload, 'utf-8'),
          };
        }
        throw new Error(`Unexpected readUrl URL: ${url}`);
      }),
    });
  }

  function componentYaml(name: string, metadataExtra: string) {
    return [
      'apiVersion: backstage.io/v1alpha1',
      'kind: Component',
      'metadata:',
      `  name: ${name}`,
      metadataExtra,
      'spec:',
      '  type: service',
      '  lifecycle: production',
      '  owner: team-a',
    ].join('\n');
  }

  it('wires catalog.placeholders config (crossRepositoryAccess and allow) into PlaceholderProcessor via dry-run locations', async () => {
    const entityUrl =
      'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml';
    const blockedEntityUrl =
      'https://gitlab.example.com/org-a/repo-a/-/blob/main/blocked-catalog-info.yaml';
    const sameIntegrationUrl =
      'https://gitlab.example.com/org-b/shared-templates/-/blob/main/tags.yaml';
    const allowlistedCrossHostUrl =
      'https://gitlab-shared.example.com/org-b/shared-templates/-/blob/main/description.txt';
    const blockedCrossHostUrl =
      'https://gitlab-shared.example.com/other-org/secret-repo/-/blob/main/secret.txt';

    const urlReader = createDryRunUrlReader(
      {
        [entityUrl]: componentYaml(
          'example-component',
          [
            '  description:',
            `    $text: ${allowlistedCrossHostUrl}`,
            '  tags:',
            `    $yaml: ${sameIntegrationUrl}`,
          ].join('\n'),
        ),
        [blockedEntityUrl]: componentYaml(
          'blocked-component',
          ['  description:', `    $text: ${blockedCrossHostUrl}`].join('\n'),
        ),
      },
      {
        [sameIntegrationUrl]: '- shared-tag\n',
        [allowlistedCrossHostUrl]: 'shared-description',
      },
    );

    const { server } = await startTestBackend({
      features: [
        catalogPlugin,
        mockServices.rootConfig.factory({
          data: {
            integrations: {
              gitlab: [
                {
                  host: 'gitlab.example.com',
                  apiBaseUrl: 'https://gitlab.example.com/api/v4',
                },
                {
                  host: 'gitlab-shared.example.com',
                  apiBaseUrl: 'https://gitlab-shared.example.com/api/v4',
                },
              ],
            },
            catalog: {
              placeholders: {
                crossRepositoryAccess: 'same-integration',
                allow: [
                  {
                    host: 'gitlab-shared.example.com',
                    paths: ['/org-b/shared-templates/'],
                  },
                ],
              },
            },
          },
        }),
        urlReader.factory,
      ],
    });

    const allowedResponse = await request(server)
      .post('/api/catalog/locations?dryRun=true')
      .send({
        type: 'url',
        target: entityUrl,
      });

    expect(allowedResponse.status).toBe(201);
    const component = allowedResponse.body.entities.find(
      (entity: { kind: string }) => entity.kind === 'Component',
    );
    expect(component?.metadata?.tags).toEqual(['shared-tag']);
    expect(component?.metadata?.description).toBe('shared-description');
    expect(urlReader.search).toHaveBeenCalledWith(
      entityUrl,
      expect.any(Object),
    );
    expect(urlReader.readUrl).toHaveBeenCalledWith(sameIntegrationUrl);
    expect(urlReader.readUrl).toHaveBeenCalledWith(allowlistedCrossHostUrl);

    const blockedResponse = await request(server)
      .post('/api/catalog/locations?dryRun=true')
      .send({
        type: 'url',
        target: blockedEntityUrl,
      });

    expect(blockedResponse.status).toBe(400);
    expect(blockedResponse.body.error?.message).toMatch(
      /Placeholder may only reference files|not allowed/i,
    );
    expect(urlReader.readUrl).not.toHaveBeenCalledWith(blockedCrossHostUrl);
  });

  it('rejects cross-repository placeholders by default in dry-run locations', async () => {
    const entityUrl =
      'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml';
    const placeholderUrl =
      'https://gitlab.example.com/org-b/shared-templates/-/blob/main/tags.yaml';

    const urlReader = createDryRunUrlReader({
      [entityUrl]: componentYaml(
        'example-component',
        ['  tags:', `    $yaml: ${placeholderUrl}`].join('\n'),
      ),
    });

    const { server } = await startTestBackend({
      features: [
        catalogPlugin,
        mockServices.rootConfig.factory({
          data: {
            integrations: {
              gitlab: [
                {
                  host: 'gitlab.example.com',
                  apiBaseUrl: 'https://gitlab.example.com/api/v4',
                },
              ],
            },
          },
        }),
        urlReader.factory,
      ],
    });

    const response = await request(server)
      .post('/api/catalog/locations?dryRun=true')
      .send({
        type: 'url',
        target: entityUrl,
      });

    expect(response.status).toBe(400);
    expect(response.body.error?.message).toMatch(
      /Placeholder may only reference files from the same repository as the entity/,
    );
    expect(urlReader.readUrl).not.toHaveBeenCalled();
  });

  it('supports source-scoped placeholder access policies via catalogProcessingExtensionPoint', async () => {
    const trustedLocationUrl =
      'https://gitlab.example.com/trusted-org/repo-a/-/blob/main/catalog-info.yaml';
    const untrustedLocationUrl =
      'https://gitlab.example.com/untrusted-org/repo-b/-/blob/main/catalog-info.yaml';
    const sharedPlaceholderUrl =
      'https://gitlab.example.com/shared-org/shared-templates/-/blob/main/tags.yaml';

    const urlReader = createDryRunUrlReader(
      {},
      {
        [sharedPlaceholderUrl]: '- policy-tag\n',
      },
    );

    const { server } = await startTestBackend({
      features: [
        catalogPlugin,
        mockServices.rootConfig.factory({
          data: {
            integrations: {
              gitlab: [
                {
                  host: 'gitlab.example.com',
                  apiBaseUrl: 'https://gitlab.example.com/api/v4',
                },
              ],
            },
          },
        }),
        urlReader.factory,
        createBackendModule({
          pluginId: 'catalog',
          moduleId: 'placeholder-access-policy',
          register(reg) {
            reg.registerInit({
              deps: {
                processing: catalogProcessingExtensionPoint,
              },
              async init({ processing }) {
                processing.addPlaceholderAccessPolicy(req => {
                  if (
                    req.context.startsWith(
                      'https://gitlab.example.com/trusted-org/',
                    ) &&
                    req.resource.startsWith(
                      'https://gitlab.example.com/shared-org/',
                    )
                  ) {
                    return 'allow';
                  }
                  return undefined;
                });
              },
            });
          },
        }),
      ],
    });

    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'policy-component',
        tags: {
          $yaml: sharedPlaceholderUrl,
        },
      },
      spec: {
        type: 'service',
        lifecycle: 'production',
        owner: 'team-a',
      },
    };

    const allowedResponse = await request(server)
      .post('/api/catalog/validate-entity')
      .send({
        entity,
        location: `url:${trustedLocationUrl}`,
      });

    expect(allowedResponse.status).toBe(200);
    expect(urlReader.readUrl).toHaveBeenCalledTimes(1);
    expect(urlReader.readUrl).toHaveBeenCalledWith(sharedPlaceholderUrl);

    const deniedResponse = await request(server)
      .post('/api/catalog/validate-entity')
      .send({
        entity,
        location: `url:${untrustedLocationUrl}`,
      });

    expect(deniedResponse.status).toBe(400);
    expect(deniedResponse.body.errors?.[0]?.message).toMatch(
      /Placeholder may only reference files from the same repository/,
    );
    expect(urlReader.readUrl).toHaveBeenCalledTimes(1);
  });
});
