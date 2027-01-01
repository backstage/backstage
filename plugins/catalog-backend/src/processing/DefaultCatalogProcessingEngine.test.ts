/*
 * Copyright 2021 The Backstage Authors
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

import { createHash, Hash } from 'node:crypto';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import {
  DeferredEntity,
  processingResult,
} from '@backstage/plugin-catalog-node';
import { locationSpecToLocationEntity } from '../util/conversion';
import { ProcessorOutputCollector } from './ProcessorOutputCollector';
import { DateTime } from 'luxon';
import waitForExpect from 'wait-for-expect';
import { StaleProcessingError } from '../database/types';
import { DefaultProcessingDatabase } from '../database/DefaultProcessingDatabase';
import { DefaultCatalogProcessingEngine } from './DefaultCatalogProcessingEngine';
import { markForStitching } from '../database/operations/stitcher/markForStitching';
import { CatalogProcessingOrchestrator } from './types';
import { ConfigReader } from '@backstage/config';
import { mockServices } from '@backstage/backend-test-utils';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';

jest.mock('../database/operations/stitcher/markForStitching');
const mockMarkForStitching = jest.mocked(markForStitching);

describe('DefaultCatalogProcessingEngine', () => {
  const db = {
    transaction: jest.fn(),
    getProcessableEntities: jest.fn(),
    updateProcessedEntity: jest.fn(),
    updateProcessedEntityErrors: jest.fn(),
    updateEntityCache: jest.fn(),
    assertProcessingClaim: jest.fn(),
    listParents: jest.fn(),
    hasMissingEntities: jest.fn(),
    setRefreshKeys: jest.fn(),
  } as unknown as jest.Mocked<DefaultProcessingDatabase>;
  const orchestrator: jest.Mocked<CatalogProcessingOrchestrator> = {
    process: jest.fn(),
  };
  const hash = {
    update: () => hash,
    digest: jest.fn(),
  } as unknown as jest.Mocked<Hash>;

  beforeEach(() => {
    jest.resetAllMocks();
    db.listParents.mockResolvedValue({
      entityRefs: [],
      unreferencedRefs: new Set(),
    });
  });

  it('should process stuff', async () => {
    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: {
        apiVersion: '1',
        kind: 'Location',
        metadata: { name: 'test' },
      },
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    const tx = (() => {}) as any;
    db.transaction.mockImplementation(cb => cb(tx));

    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'foo',
            id: '1',
            processingRevision: 'claimed-revision',
            unprocessedEntity: {
              apiVersion: '1',
              kind: 'Location',
              metadata: { name: 'test' },
            },
            resultHash: '',
            state: [] as any,
            nextUpdateAt: DateTime.now(),
          },
        ],
      });
    db.updateProcessedEntity.mockResolvedValue({
      relationsChange: { deleted: [], inserted: [] },
    });

    await engine.start();
    await waitForExpect(() => {
      expect(orchestrator.process).toHaveBeenCalledTimes(1);
      expect(orchestrator.process).toHaveBeenCalledWith({
        entity: {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'test' },
        },
        state: [], // State is forwarded as is, even if it's a bad format
      });
      expect(db.updateProcessedEntity).toHaveBeenCalledWith(
        tx,
        expect.objectContaining({ processingRevision: 'claimed-revision' }),
      );
      expect(mockMarkForStitching).toHaveBeenCalledWith({
        knex: tx,
        entityRefs: new Set(['location:default/test']),
      });
    });
    await engine.stop();
  });

  it.each([
    'assertProcessingClaim',
    'updateEntityCache',
    'updateProcessedEntityErrors',
    'updateProcessedEntity',
  ] as const)('discards stale work rejected by %s', async write => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    const errors = [new Error('obsolete error')];
    const unchanged = write === 'assertProcessingClaim';
    hash.digest.mockReturnValue(
      unchanged ? 'old-result-hash' : 'new-result-hash',
    );
    orchestrator.process.mockResolvedValue(
      write === 'updateProcessedEntityErrors'
        ? { ok: false, errors }
        : {
            ok: true,
            completedEntity: entity,
            relations: [],
            errors,
            deferredEntities: [],
            state: unchanged ? {} : { changed: true },
            refreshKeys: [],
          },
    );
    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    db.getProcessableEntities
      .mockResolvedValue({ items: [] })
      .mockResolvedValueOnce({
        items: [
          {
            id: '1',
            processingRevision: 'claimed-revision',
            entityRef: 'location:default/test',
            unprocessedEntity: entity,
            resultHash: 'old-result-hash',
            nextUpdateAt: DateTime.now(),
          },
        ],
      });
    db[write].mockRejectedValueOnce(new StaleProcessingError('stale'));
    const logger = mockServices.logger.mock();
    const events = mockServices.events.mock();
    const onProcessingError = jest.fn();
    const add = jest.fn();
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger,
      processingDatabase: db,
      knex: { client: { config: { client: 'pg' } } } as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events,
      onProcessingError,
      metrics: metricsServiceMock.mock({ createCounter: () => ({ add }) }),
    });

    await engine.start();
    try {
      await waitForExpect(() => {
        expect(logger.debug).toHaveBeenCalledWith(
          'Discarding stale processing result for location:default/test',
        );
      });
      expect(db[write]).toHaveBeenCalledTimes(1);
      expect(db.updateEntityCache).toHaveBeenCalledTimes(unchanged ? 0 : 1);
      expect(add).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledWith(1, { result: 'stale' });
      expect(logger.warn).not.toHaveBeenCalled();
      expect(mockMarkForStitching).not.toHaveBeenCalled();
      expect(events.publish).not.toHaveBeenCalled();
      expect(onProcessingError).not.toHaveBeenCalled();
      expect(db.updateProcessedEntity).toHaveBeenCalledTimes(
        write === 'updateProcessedEntity' ? 1 : 0,
      );
    } finally {
      await engine.stop();
    }
  });

  it('should process stuff even if the first attempt fail', async () => {
    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: {
        apiVersion: '1',
        kind: 'Location',
        metadata: { name: 'test' },
      },
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockRejectedValueOnce(new Error('I FAILED'))
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'foo',
            id: '1',
            processingRevision: 'claimed-revision',
            unprocessedEntity: {
              apiVersion: '1',
              kind: 'Location',
              metadata: { name: 'test' },
            },
            resultHash: '',
            state: { cache: { myProcessor: { myKey: 'myValue' } } },
            nextUpdateAt: DateTime.now(),
          },
        ],
      });
    db.updateProcessedEntity.mockImplementation(async () => ({
      relationsChange: { deleted: [], inserted: [] },
    }));

    await engine.start();
    await waitForExpect(() => {
      expect(orchestrator.process).toHaveBeenCalledTimes(1);
      expect(orchestrator.process).toHaveBeenCalledWith({
        entity: {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'test' },
        },
        state: { cache: { myProcessor: { myKey: 'myValue' } } },
      });
    });
    await engine.stop();
  });

  it('stores processing errors and schedules stitching in one transaction', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    orchestrator.process.mockResolvedValue({ ok: false, errors: [] });
    hash.digest.mockReturnValue('new-result-hash');

    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: { client: { config: { client: 'pg' } } } as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });
    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    mockMarkForStitching
      .mockRejectedValueOnce(
        Object.assign(new Error('deadlock detected'), { code: '40P01' }),
      )
      .mockResolvedValue(undefined);
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            processingRevision: 'claimed-revision',
            unprocessedEntity: entity,
            resultHash: 'old-result-hash',
            locationKey: 'key',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });

    await engine.start();
    await waitForExpect(() => {
      const tx1 = db.updateProcessedEntityErrors.mock.calls[0]?.[0];
      const tx2 = db.updateProcessedEntityErrors.mock.calls[1]?.[0];
      expect(db.updateEntityCache).toHaveBeenCalledWith(expect.anything(), {
        id: '1',
        processingRevision: 'claimed-revision',
        locationKey: 'key',
        state: {},
      });
      expect(db.updateProcessedEntityErrors).toHaveBeenNthCalledWith(
        1,
        tx1,
        expect.objectContaining({
          id: '1',
          processingRevision: 'claimed-revision',
          locationKey: 'key',
          resultHash: 'new-result-hash',
        }),
      );
      expect(mockMarkForStitching).toHaveBeenNthCalledWith(1, {
        knex: tx1,
        entityRefs: ['location:default/test'],
      });
      expect(db.updateProcessedEntityErrors).toHaveBeenNthCalledWith(
        2,
        tx2,
        expect.objectContaining({ id: '1', resultHash: 'new-result-hash' }),
      );
      expect(mockMarkForStitching).toHaveBeenNthCalledWith(2, {
        knex: tx2,
        entityRefs: ['location:default/test'],
      });
      expect(tx1).not.toBe(tx2);
    });
    await engine.stop();
  });

  it('recomputes changed relation sources when retrying a successful processing transaction', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: entity,
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });
    hash.digest.mockReturnValue('new-result-hash');
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: { client: { config: { client: 'pg' } } } as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });
    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    const relation = (source: string) => ({
      source_entity_ref: source,
      target_entity_ref: 'location:default/test',
      type: 'hasPart',
    });
    db.updateProcessedEntity
      .mockResolvedValueOnce({
        relationsChange: {
          deleted: [relation('component:default/rolled-back')],
          inserted: [],
        },
      })
      .mockResolvedValueOnce({
        relationsChange: {
          deleted: [relation('component:default/removed')],
          inserted: [relation('component:default/added')],
        },
      });
    mockMarkForStitching
      .mockRejectedValueOnce(
        Object.assign(new Error('deadlock detected'), { code: '40P01' }),
      )
      .mockResolvedValue(undefined);
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            processingRevision: 'claimed-revision',
            unprocessedEntity: entity,
            resultHash: 'old-result-hash',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });

    try {
      await engine.start();
      await waitForExpect(() => {
        expect(mockMarkForStitching).toHaveBeenCalledTimes(2);
        expect(db.updateProcessedEntity).toHaveBeenCalledTimes(2);
        const tx1 = db.updateProcessedEntity.mock.calls[0][0];
        const tx2 = db.updateProcessedEntity.mock.calls[1][0];
        expect(tx1).not.toBe(tx2);
        expect(mockMarkForStitching).toHaveBeenNthCalledWith(1, {
          knex: tx1,
          entityRefs: new Set([
            'location:default/test',
            'component:default/rolled-back',
          ]),
        });
        expect(mockMarkForStitching).toHaveBeenNthCalledWith(2, {
          knex: tx2,
          entityRefs: new Set([
            'location:default/test',
            'component:default/removed',
            'component:default/added',
          ]),
        });
        expect(orchestrator.process).toHaveBeenCalledTimes(1);
      });
    } finally {
      await engine.stop();
    }
  });

  async function processChildren(
    parent: Entity,
    deferredEntities: DeferredEntity[],
    resultHash = '',
  ) {
    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: parent,
      deferredEntities,
      relations: [],
      errors: [],
      state: {},
      refreshKeys: [],
    });
    const result = createHash('sha1');
    const digest = jest.spyOn(result, 'digest');
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => result,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });
    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [
          {
            id: '1',
            entityRef: stringifyEntityRef(parent),
            unprocessedEntity: parent,
            processingRevision: 'claimed-revision',
            resultHash,
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      })
      .mockResolvedValue({ items: [] });
    db.updateProcessedEntity.mockResolvedValue({
      relationsChange: { deleted: [], inserted: [] },
    });
    await engine.start();
    try {
      await waitForExpect(() => expect(digest).toHaveBeenCalled());
    } finally {
      await engine.stop();
    }
  }

  it('keeps the last definition for the first nonempty key and the last keyless definition when no key is given', async () => {
    const location = { type: 'url', target: 'https://example.com/parent' };
    const parent = locationSpecToLocationEntity({ location });
    const child = { type: 'url', target: 'https://example.com/child' };
    const generated = locationSpecToLocationEntity({
      location: child,
      parentEntity: parent,
    });
    const collector = new ProcessorOutputCollector(
      mockServices.logger.mock(),
      parent,
    );
    const emit = collector.generic();
    const component = {
      apiVersion: '1',
      kind: 'Component',
      metadata: { name: 'foo' },
    };
    emit(processingResult.entity(location, generated, { locationKey: null }));
    emit(processingResult.entity(location, component, { locationKey: null }));
    emit(processingResult.location(child));
    emit(
      processingResult.entity(location, {
        ...generated,
        metadata: { ...generated.metadata, title: 'latest' },
      }),
    );
    emit(
      processingResult.entity(location, generated, { locationKey: 'conflict' }),
    );
    emit(processingResult.entity(location, generated, { locationKey: null }));
    emit(
      processingResult.entity(
        location,
        {
          ...component,
          metadata: { name: 'FOO', namespace: 'default', title: 'latest' },
        },
        { locationKey: null },
      ),
    );

    await processChildren(parent, collector.results().deferredEntities);

    expect(db.listParents.mock.calls[0][0].entityRefs).toEqual([
      stringifyEntityRef(parent),
      stringifyEntityRef(generated),
      'component:default/foo',
    ]);
    expect([
      ...db.updateProcessedEntity.mock.calls[0][1].deferredEntities.values(),
    ]).toMatchObject([
      {
        entity: {
          metadata: { name: generated.metadata.name, title: 'latest' },
        },
        locationKey: 'url:https://example.com/parent',
      },
      {
        entity: { metadata: { name: 'FOO', title: 'latest' } },
        locationKey: undefined,
      },
    ]);
  });

  it('skips writes for unchanged unique emissions with a legacy result hash', async () => {
    const parent = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'parent' },
    };
    const children = [
      {
        entity: { apiVersion: '1', kind: 'Component', metadata: { name: 'b' } },
        locationKey: 'key',
      },
      {
        entity: { apiVersion: '1', kind: 'Component', metadata: { name: 'a' } },
      },
    ];
    // The engine hashed unique children in sorted order before deduplication was introduced.
    const legacyHash = 'e039fddb92e6740dde0eea86677290418b5c4ceb';
    await processChildren(parent, children, legacyHash);

    expect(db.updateProcessedEntity).not.toHaveBeenCalled();
    expect(db.updateEntityCache).not.toHaveBeenCalled();
    expect(mockMarkForStitching).not.toHaveBeenCalled();
  });

  it('runs fully when hash mismatches, early-outs when hash matches', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };

    const refreshState = {
      id: '',
      processingRevision: 'claimed-revision',
      entityRef: '',
      unprocessedEntity: entity,
      resultHash: 'the matching hash',
      state: {},
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    hash.digest.mockReturnValue('the matching hash');

    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: entity,
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [{ ...refreshState, resultHash: 'NOT RIGHT' }],
      })
      .mockResolvedValue({ items: [] });
    db.updateProcessedEntity.mockImplementation(async () => ({
      relationsChange: { deleted: [], inserted: [] },
    }));

    await engine.start();

    await waitForExpect(() => {
      expect(orchestrator.process).toHaveBeenCalledTimes(1);
      expect(hash.digest).toHaveBeenCalledTimes(1);
      expect(db.updateProcessedEntity).toHaveBeenCalledTimes(1);
      expect(db.listParents).toHaveBeenCalledTimes(1);
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect(db.updateEntityCache).not.toHaveBeenCalled();

    db.getProcessableEntities
      .mockReset()
      .mockResolvedValueOnce({
        items: [
          {
            ...refreshState,
            locationKey: 'key',
            state: { something: 'different' },
          },
        ],
      })
      .mockResolvedValue({ items: [] });

    await waitForExpect(() => {
      expect(orchestrator.process).toHaveBeenCalledTimes(2);
      expect(hash.digest).toHaveBeenCalledTimes(2);
      expect(db.updateProcessedEntity).toHaveBeenCalledTimes(1);
      expect(db.updateEntityCache).toHaveBeenCalledTimes(1);
      expect(db.listParents).toHaveBeenCalledTimes(2);
      expect(db.hasMissingEntities).not.toHaveBeenCalled();
      expect(db.assertProcessingClaim).not.toHaveBeenCalled();
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect(db.updateEntityCache).toHaveBeenCalledWith(expect.anything(), {
      id: '',
      processingRevision: 'claimed-revision',
      locationKey: 'key',
      state: { ttl: 5 },
    });
    await engine.stop();
  });

  it('should decrease the state ttl if there are errors', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };

    const refreshState = {
      id: '',
      processingRevision: 'claimed-revision',
      entityRef: '',
      unprocessedEntity: entity,
      resultHash: 'the matching hash',
      state: { some: 'value', ttl: 1 },
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    hash.digest.mockReturnValue('the matching hash');

    orchestrator.process.mockResolvedValue({
      ok: false,
      errors: [],
    });

    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    await engine.start();

    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [refreshState],
      })
      .mockResolvedValue({ items: [] });
    db.updateProcessedEntity.mockImplementation(async () => ({
      relationsChange: { deleted: [], inserted: [] },
    }));

    await waitForExpect(() => {
      expect(db.updateEntityCache).toHaveBeenCalledTimes(1);
    });

    expect(db.updateEntityCache).toHaveBeenCalledWith(expect.anything(), {
      id: '',
      processingRevision: 'claimed-revision',
      state: { some: 'value', ttl: 0 },
    });

    // Second run, the TTL should now reach 0 and the cache should be cleared
    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [
          {
            ...refreshState,
            state: db.updateEntityCache.mock.calls[0][1].state,
          },
        ],
      })
      .mockResolvedValue({ items: [] });

    db.updateEntityCache.mockReset();
    await waitForExpect(() => {
      expect(db.updateEntityCache).toHaveBeenCalledTimes(1);
    });

    expect(db.updateEntityCache).toHaveBeenCalledWith(expect.anything(), {
      id: '',
      processingRevision: 'claimed-revision',
      state: {},
    });

    await engine.stop();
  });

  it('should stitch both the previous and new sources when relations change', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      processingRevision: 'claimed-revision',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [processableEntity],
      })
      .mockResolvedValueOnce({
        items: [processableEntity],
      });
    db.updateProcessedEntity
      .mockImplementationOnce(async () => ({
        relationsChange: {
          deleted: [],
          inserted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
            {
              source_entity_ref: 'k:ns/other2',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
        },
      }))
      .mockImplementationOnce(async () => ({
        relationsChange: {
          deleted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
          inserted: [
            {
              source_entity_ref: 'k:ns/other3',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
        },
      }));

    orchestrator.process
      .mockResolvedValueOnce({
        ok: true,
        completedEntity: entity,
        relations: [
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other1' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other2' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
        ],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      })
      .mockResolvedValueOnce({
        ok: true,
        completedEntity: entity,
        relations: [
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other2' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other3' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
        ],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(2);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other1', 'k:ns/other2']),
    );
    expect([...mockMarkForStitching.mock.calls[1][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other1', 'k:ns/other3']),
    );
    await engine.stop();
  });

  it('should stitch both the previous and new sources when relation target changes', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      processingRevision: 'claimed-revision',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [processableEntity],
      })
      .mockResolvedValueOnce({
        items: [processableEntity],
      });
    db.updateProcessedEntity
      .mockImplementationOnce(async () => ({
        relationsChange: {
          deleted: [],
          inserted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
        },
      }))
      .mockImplementationOnce(async () => ({
        relationsChange: {
          deleted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
          inserted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/newtarget',
            },
          ],
        },
      }));

    orchestrator.process
      .mockResolvedValueOnce({
        ok: true,
        completedEntity: entity,
        relations: [
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other1' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
        ],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      })
      .mockResolvedValueOnce({
        ok: true,
        completedEntity: entity,
        // change just the target of the relationship to a new entity,
        // leaving the source and relation type the same.
        // see: https://github.com/backstage/backstage/issues/27325
        relations: [
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other1' },
            target: { kind: 'k', namespace: 'ns', name: 'newtarget' },
          },
        ],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(2);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other1']),
    );
    // As a result of switching the relationship for source other1 to
    // a new target entity, the other1 relationship source must be
    // restitched.
    expect([...mockMarkForStitching.mock.calls[1][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other1']),
    );
    await engine.stop();
  });

  it('should not stitch sources entities when relations are the same', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      processingRevision: 'claimed-revision',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.getProcessableEntities.mockResolvedValueOnce({
      items: [processableEntity],
    });
    db.updateProcessedEntity.mockImplementationOnce(async () => ({
      relationsChange: { deleted: [], inserted: [] },
    }));

    orchestrator.process.mockResolvedValueOnce({
      ok: true,
      completedEntity: entity,
      relations: [
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other1' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other2' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
      ],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual([
      'k:ns/me',
    ]);
    await engine.stop();
  });

  it('should stitch sources entities when new relation of different type added', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      processingRevision: 'claimed-revision',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.getProcessableEntities.mockResolvedValueOnce({
      items: [processableEntity],
    });
    db.updateProcessedEntity.mockImplementationOnce(async () => ({
      relationsChange: {
        deleted: [],
        inserted: [
          {
            source_entity_ref: 'k:ns/other2',
            type: 'u',
            target_entity_ref: 'k:ns/me',
          },
        ],
      },
    }));

    orchestrator.process.mockResolvedValueOnce({
      ok: true,
      completedEntity: entity,
      relations: [
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other1' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other2' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
        {
          type: 'u',
          source: { kind: 'k', namespace: 'ns', name: 'other2' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
      ],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other2']),
    );
    await engine.stop();
  });

  it('should stitch sources entities when relation is removed', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      processingRevision: 'claimed-revision',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.getProcessableEntities.mockResolvedValueOnce({
      items: [processableEntity],
    });
    db.updateProcessedEntity.mockImplementationOnce(async () => ({
      relationsChange: {
        deleted: [
          {
            source_entity_ref: 'k:ns/other2',
            type: 't',
            target_entity_ref: 'k:ns/me',
          },
        ],
        inserted: [],
      },
    }));

    orchestrator.process.mockResolvedValueOnce({
      ok: true,
      completedEntity: entity,
      relations: [
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other1' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
      ],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other2']),
    );
    await engine.stop();
  });
});
