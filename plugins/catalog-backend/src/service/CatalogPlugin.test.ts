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
import { catalogAnalysisExtensionPoint } from '@backstage/plugin-catalog-node';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { catalogEntityChangesExtensionPoint } from '@backstage/plugin-catalog-node/alpha';

describe('catalogPlugin', () => {
  it('schedules a task for each entity changes consumer', async () => {
    const scheduler = mockServices.scheduler.mock();
    await startTestBackend({
      features: [
        scheduler.factory,
        catalogPlugin,
        createBackendModule({
          pluginId: 'catalog',
          moduleId: 'entity-changes-consumer',
          register(reg) {
            reg.registerInit({
              deps: { entityChanges: catalogEntityChangesExtensionPoint },
              async init({ entityChanges }) {
                entityChanges.addConsumer({ id: 'test', consume: jest.fn() });
              },
            });
          },
        }),
      ],
    });

    expect(scheduler.scheduleTask).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'catalog-entity-changes-consumer:test',
      }),
    );
  });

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
});
