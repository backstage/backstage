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
import {
  createMockDirectory,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { symlink } from 'node:fs/promises';
import path from 'node:path';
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
import { Entity } from '@backstage/catalog-model';

describe('catalogPlugin', () => {
  const files = createMockDirectory();

  it('ingests configured file locations and reports read errors', async () => {
    const component = (name: string) => `apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: ${name}
spec:
  type: service
  lifecycle: experimental
  owner: team-a
`;
    const cases: Array<{
      pattern: string;
      entries: Record<string, string>;
      relative?: boolean;
    }> = [
      {
        pattern: 'literal/component.yaml',
        entries: { 'literal/component.yaml': 'literal' },
      },
      { pattern: 'star/c*.yaml', entries: { 'star/component.yaml': 'star' } },
      {
        pattern: 'star-dir/dir/*.yaml',
        entries: { 'star-dir/dir/api.yaml': 'star-dir' },
      },
      {
        pattern: 'recursive/**/*.yaml',
        entries: {
          'recursive/first.yaml': 'recursive-first',
          'recursive/nested/second.yaml': 'recursive-second',
        },
      },
      {
        pattern: 'relative/**/*.yaml',
        entries: { 'relative/dir/api.yaml': 'relative' },
        relative: true,
      },
      {
        pattern: 'braces/**/*.{yaml,yml}',
        entries: { 'braces/a.yaml': 'brace-yaml', 'braces/b.yml': 'brace-yml' },
      },
      {
        pattern: 'question/compon?nt.yaml',
        entries: { 'question/component.yaml': 'question' },
      },
      {
        pattern: 'class/[c]omponent.yaml',
        entries: { 'class/component.yaml': 'class' },
      },
      {
        pattern: 'negated-class/[!x]omponent.yaml',
        entries: { 'negated-class/component.yaml': 'negated-class' },
      },
      {
        pattern: 'extglob/@(component|other).yaml',
        entries: { 'extglob/component.yaml': 'extglob' },
      },
      {
        pattern: 'negated-extglob/!(api).yaml',
        entries: { 'negated-extglob/component.yaml': 'negated-extglob' },
      },
      {
        pattern: 'dot-recursive/**/*.yaml',
        entries: { 'dot-recursive/visible.yaml': 'dot-visible' },
      },
      {
        pattern: 'dot-explicit/.*.yaml',
        entries: { 'dot-explicit/.hidden.yaml': 'dot-explicit' },
      },
      {
        pattern: 'dot-literal/.hidden/inner.yaml',
        entries: { 'dot-literal/.hidden/inner.yaml': 'dot-literal' },
      },
    ];
    const expectedNames = cases.flatMap(({ entries }) =>
      Object.values(entries),
    );
    const content = Object.fromEntries(
      cases.flatMap(({ entries }) =>
        Object.entries(entries).map(([file, name]) => [file, component(name)]),
      ),
    );
    Object.assign(content, {
      'dot-recursive/.hidden.yaml': 'invalid: [',
      'dot-recursive/.hidden-dir/inner.yaml': 'invalid: [',
      'negated-class/xomponent.yaml': 'invalid: [',
      'negated-extglob/api.yaml': 'invalid: [',
      'required-missing': {},
      directory: {},
      'outside/file.yaml': component('symlink-file'),
      'outside/literal/literal.yaml': component('symlink-literal'),
      'outside/recursive/recursive.yaml': component('symlink-recursive'),
      'outside/recursive/nested/hidden.yaml': 'invalid: [',
      'optional/location.yaml': `apiVersion: backstage.io/v1alpha1
kind: Location
metadata:
  name: optional-missing
spec:
  type: file
  target: ${JSON.stringify(files.resolve('optional/*.nomatch'))}
  presence: optional
`,
    });
    files.setContent(content);

    const targets = cases.map(({ pattern, relative }) => {
      const target = files.resolve(pattern);
      return relative ? path.relative(process.cwd(), target) : target;
    });
    targets.push(files.resolve('optional/location.yaml'));

    const errorTargets = [
      {
        target: files.resolve('required-missing/*.yaml'),
        message: 'does not exist',
      },
      { target: files.resolve('directory'), message: 'could not be read' },
    ];
    files.addContent({
      'link-file': {},
      'link-literal': {},
      'link-recursive': {},
      'link-broken': {},
    });
    await symlink(
      files.resolve('outside/file.yaml'),
      files.resolve('link-file/link.yaml'),
      'file',
    );
    await symlink(
      files.resolve('outside/literal'),
      files.resolve('link-literal/link'),
      'dir',
    );
    await symlink(
      files.resolve('outside/recursive'),
      files.resolve('link-recursive/link'),
      'dir',
    );
    await symlink(
      files.resolve('outside/missing.yaml'),
      files.resolve('link-broken/broken.yaml'),
      'file',
    );
    targets.push(
      files.resolve('link-file/*.yaml'),
      files.resolve('link-literal/link/literal.yaml'),
      files.resolve('link-recursive/**/*.yaml'),
    );
    expectedNames.push('symlink-file', 'symlink-literal', 'symlink-recursive');
    errorTargets.push({
      target: files.resolve('link-broken/*.yaml'),
      message: 'could not be read',
    });
    targets.push(...errorTargets.map(({ target }) => target));

    const processingErrors = new Map<unknown, Error[]>();
    const backend = await startTestBackend({
      features: [
        mockServices.rootConfig.factory({
          data: {
            catalog: {
              locations: targets.map(target => ({ type: 'file', target })),
            },
          },
        }),
        catalogPlugin,
        createBackendModule({
          pluginId: 'catalog',
          moduleId: 'capture-file-errors',
          register(reg) {
            reg.registerInit({
              deps: { processing: catalogProcessingExtensionPoint },
              async init({ processing }) {
                processing.setOnProcessingErrorHandler(
                  ({ unprocessedEntity, errors }) => {
                    processingErrors.set(
                      unprocessedEntity.spec?.target,
                      errors,
                    );
                  },
                );
              },
            });
          },
        }),
      ],
    });

    try {
      const deadline = Date.now() + 30_000;
      let entities: Entity[] = [];
      do {
        const response = await request(backend.server)
          .get('/api/catalog/entities')
          .expect(200);
        const currentEntities: Entity[] = response.body;
        entities = currentEntities;
        const currentNames = currentEntities
          .filter(entity => entity.kind === 'Component')
          .map(entity => entity.metadata.name);
        const errorsPresent = errorTargets.every(({ target }) =>
          processingErrors.has(target),
        );
        if (
          expectedNames.every(name => currentNames.includes(name)) &&
          errorsPresent &&
          currentEntities.some(
            entity => entity.metadata.name === 'optional-missing',
          )
        ) {
          break;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
      } while (Date.now() < deadline);

      expect(
        entities
          .filter(entity => entity.kind === 'Component')
          .map(entity => entity.metadata.name)
          .toSorted(),
      ).toEqual(expectedNames.toSorted());
      for (const { target, message } of errorTargets) {
        expect(processingErrors.get(target)).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              message: expect.stringContaining(message),
            }),
          ]),
        );
      }
      const optional = entities.find(
        entity => entity.metadata.name === 'optional-missing',
      );
      expect(optional).toBeDefined();
      expect(processingErrors.has(files.resolve('optional/*.nomatch'))).toBe(
        false,
      );
    } finally {
      await backend.stop();
    }
  }, 60_000);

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
